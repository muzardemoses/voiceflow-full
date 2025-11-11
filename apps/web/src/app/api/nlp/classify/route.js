import { auth } from "@/auth";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { text } = await request.json();

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return Response.json({ error: "No text provided" }, { status: 400 });
    }

    // Call Google Cloud Natural Language API for classification
    const nlpResponse = await fetch(
      `https://language.googleapis.com/v1/documents:classifyText?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document: {
            content: text,
            type: "PLAIN_TEXT",
          },
        }),
      },
    );

    // Also get sentiment analysis for better classification
    const sentimentResponse = await fetch(
      `https://language.googleapis.com/v1/documents:analyzeSentiment?key=${process.env.GOOGLE_CLOUD_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          document: {
            content: text,
            type: "PLAIN_TEXT",
          },
        }),
      },
    );

    let category = "reflection"; // default
    let confidence = 50; // default confidence
    let priority = "medium";
    let dueDate = null;
    let tags = [];

    // Classification logic based on content analysis
    const lowerText = text.toLowerCase();

    // Task detection patterns
    const taskPatterns = [
      /\b(remind me|remember to|need to|have to|must|should|call|send|email|buy|get|pick up|finish|complete|do)\b/i,
      /\b(schedule|meeting|appointment|deadline)\b/i,
      /\b(task|todo|action|work)\b/i,
    ];

    // Reminder detection patterns
    const reminderPatterns = [
      /\b(tomorrow|next week|next month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
      /\b(\d{1,2}:\d{2}|am|pm|morning|afternoon|evening|night)\b/i,
      /\b(remind|reminder|alert|notification)\b/i,
      /\b(at|on|by|before|after)\s+\d/i,
    ];

    // Idea/Goal detection patterns
    const ideaPatterns = [
      /\b(i want to|i should|i could|maybe|what if|idea|brainstorm|concept)\b/i,
      /\b(start|begin|learn|improve|goal|plan|vision)\b/i,
      /\b(project|initiative|opportunity)\b/i,
    ];

    // Reflection detection patterns
    const reflectionPatterns = [
      /\b(i feel|i think|i believe|today was|feeling|emotion)\b/i,
      /\b(grateful|thankful|happy|sad|excited|worried|stressed)\b/i,
      /\b(reflection|journal|thought|mood)\b/i,
    ];

    // Priority detection
    const urgentPatterns =
      /\b(urgent|asap|immediately|critical|important|emergency)\b/i;
    const lowPatterns = /\b(later|sometime|eventually|maybe|if possible)\b/i;

    // Time extraction for due dates
    const timePatterns = {
      tomorrow: () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0);
        return tomorrow;
      },
      "next week": () => {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        nextWeek.setHours(9, 0, 0, 0);
        return nextWeek;
      },
      "this week": () => {
        const thisWeek = new Date();
        thisWeek.setDate(thisWeek.getDate() + 3);
        thisWeek.setHours(9, 0, 0, 0);
        return thisWeek;
      },
    };

    // Classify based on patterns
    let taskScore = 0;
    let reminderScore = 0;
    let ideaScore = 0;
    let reflectionScore = 0;

    // Score each category
    taskPatterns.forEach((pattern) => {
      if (pattern.test(text)) taskScore += 30;
    });

    reminderPatterns.forEach((pattern) => {
      if (pattern.test(text)) reminderScore += 25;
    });

    ideaPatterns.forEach((pattern) => {
      if (pattern.test(text)) ideaScore += 25;
    });

    reflectionPatterns.forEach((pattern) => {
      if (pattern.test(text)) reflectionScore += 20;
    });

    // Determine category based on highest score
    const scores = { taskScore, reminderScore, ideaScore, reflectionScore };
    const maxScore = Math.max(
      taskScore,
      reminderScore,
      ideaScore,
      reflectionScore,
    );

    if (maxScore > 0) {
      if (taskScore === maxScore) {
        category = "task";
        confidence = Math.min(90, 60 + taskScore);
      } else if (reminderScore === maxScore) {
        category = "reminder";
        confidence = Math.min(90, 60 + reminderScore);
      } else if (ideaScore === maxScore) {
        category = "idea";
        confidence = Math.min(90, 60 + ideaScore);
      } else {
        category = "reflection";
        confidence = Math.min(90, 50 + reflectionScore);
      }
    }

    // Determine priority
    if (urgentPatterns.test(text)) {
      priority = "high";
    } else if (lowPatterns.test(text)) {
      priority = "low";
    }

    // Extract due date for tasks and reminders
    if (category === "task" || category === "reminder") {
      for (const [timePhrase, dateFunc] of Object.entries(timePatterns)) {
        if (lowerText.includes(timePhrase)) {
          dueDate = dateFunc().toISOString();
          break;
        }
      }
    }

    // Extract tags
    const commonTags = [
      "work",
      "personal",
      "health",
      "finance",
      "family",
      "friends",
      "learning",
      "travel",
    ];
    commonTags.forEach((tag) => {
      if (lowerText.includes(tag)) {
        tags.push(tag);
      }
    });

    // Generate title from first part of text
    const title = text.length > 100 ? text.substring(0, 100) + "..." : text;

    return Response.json({
      category,
      confidence,
      priority,
      dueDate,
      tags,
      title,
      analysis: {
        scores,
        textLength: text.length,
        hasTimeReference: reminderScore > 0,
        hasActionWords: taskScore > 0,
      },
    });
  } catch (error) {
    console.error("Classification error:", error);
    return Response.json({ error: "Failed to classify text" }, { status: 500 });
  }
}
