import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

// Transcribe audio and analyze with AI using Google Cloud
export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { transcription } = body;

    if (!transcription) {
      return Response.json(
        { error: "Transcription text is required" },
        { status: 400 },
      );
    }

    // Classify the transcription using our NLP endpoint
    const classifyResponse = await fetch(
      `${process.env.APP_URL}/api/nlp/classify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: request.headers.get("cookie") || "",
        },
        body: JSON.stringify({ text: transcription }),
      },
    );

    if (!classifyResponse.ok) {
      console.error("Failed to classify transcription");
      return Response.json(
        { error: "Failed to classify transcription" },
        { status: 500 },
      );
    }

    const classification = await classifyResponse.json();

    // Create the voice entry with classification analysis
    const result = await sql`
      INSERT INTO voice_entries (
        user_id, 
        type, 
        title, 
        content, 
        transcription,
        priority,
        due_date,
        tags,
        confidence_score,
        processed_at,
        created_at
      ) VALUES (
        ${session.user.id},
        ${classification.category},
        ${classification.title},
        ${transcription},
        ${transcription},
        ${classification.priority},
        ${classification.dueDate},
        ${classification.tags},
        ${classification.confidence},
        NOW(),
        NOW()
      ) RETURNING *
    `;

    const entry = result[0];

    // Update user analytics for today
    const today = new Date().toISOString().split("T")[0];

    await sql`
      INSERT INTO user_analytics (user_id, date, total_entries, tasks_completed, reflections_count, ideas_count, reminders_count, productivity_score)
      VALUES (${session.user.id}, ${today}, 1, 0, 
        ${classification.category === "reflection" ? 1 : 0},
        ${classification.category === "idea" ? 1 : 0},
        ${classification.category === "reminder" ? 1 : 0},
        ${classification.confidence})
      ON CONFLICT (user_id, date) 
      DO UPDATE SET 
        total_entries = user_analytics.total_entries + 1,
        reflections_count = user_analytics.reflections_count + ${classification.category === "reflection" ? 1 : 0},
        ideas_count = user_analytics.ideas_count + ${classification.category === "idea" ? 1 : 0},
        reminders_count = user_analytics.reminders_count + ${classification.category === "reminder" ? 1 : 0},
        productivity_score = (user_analytics.productivity_score + ${classification.confidence}) / 2
    `;

    return Response.json({
      entry: {
        id: entry.id,
        type: entry.type,
        title: entry.title,
        content: entry.content,
        confidence: entry.confidence_score,
        priority: entry.priority,
        dueDate: entry.due_date,
        tags: entry.tags,
        createdAt: entry.created_at,
      },
      classification,
      message: "Voice entry transcribed and analyzed successfully",
    });
  } catch (error) {
    console.error("Error processing transcription:", error);
    return Response.json(
      { error: "Failed to process transcription" },
      { status: 500 },
    );
  }
}
