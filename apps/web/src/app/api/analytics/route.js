import { auth } from "@/auth";
import sql from "@/app/api/utils/sql";

// Get user analytics and insights
export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "week"; // week, month, quarter

    let days = 7;
    if (period === "month") days = 30;
    if (period === "quarter") days = 90;

    // Get today's stats specifically
    const todayStats = await sql`
      SELECT 
        COUNT(*) as total_entries,
        COUNT(CASE WHEN type = 'task' AND completed = true THEN 1 END) as tasks_completed,
        COUNT(CASE WHEN type = 'task' THEN 1 END) as total_tasks,
        COUNT(CASE WHEN type = 'reflection' THEN 1 END) as reflections_added,
        COUNT(CASE WHEN type = 'idea' THEN 1 END) as ideas_captured,
        COUNT(CASE WHEN type = 'reminder' THEN 1 END) as reminders_set
      FROM voice_entries 
      WHERE user_id = ${session.user.id} 
        AND DATE(created_at) = CURRENT_DATE
    `;

    // Get basic stats for the period
    const statsResult = await sql`
      SELECT 
        COUNT(*) as total_entries,
        COUNT(*) FILTER (WHERE type = 'task') as total_tasks,
        COUNT(*) FILTER (WHERE type = 'task' AND completed = true) as tasks_completed,
        COUNT(*) FILTER (WHERE type = 'reflection') as reflections_added,
        COUNT(*) FILTER (WHERE type = 'idea') as ideas_captured,
        COUNT(*) FILTER (WHERE type = 'reminder') as reminders_set,
        AVG(confidence_score) as avg_confidence
      FROM voice_entries 
      WHERE user_id = ${session.user.id} 
        AND created_at >= NOW() - INTERVAL '${days} days'
    `;

    const stats = statsResult[0];
    const todayData = todayStats[0];

    // Calculate productivity score based on completion rate and engagement
    const completionRate =
      stats.total_tasks > 0
        ? (stats.tasks_completed / stats.total_tasks) * 100
        : 0;
    const engagementScore = Math.min((stats.total_entries / days) * 25, 100); // 4+ entries per day = 100%
    const productivityScore = Math.round(
      completionRate * 0.7 + engagementScore * 0.3,
    );

    // Get category breakdown
    const categoryResult = await sql`
      SELECT 
        type,
        COUNT(*) as count,
        ROUND((COUNT(*) * 100.0 / SUM(COUNT(*)) OVER()), 0) as percentage
      FROM voice_entries 
      WHERE user_id = ${session.user.id} 
        AND created_at >= NOW() - INTERVAL '${days} days'
      GROUP BY type
      ORDER BY count DESC
    `;

    // Get daily analytics for trend analysis
    const dailyResult = await sql`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as total_entries,
        COUNT(*) FILTER (WHERE type = 'task' AND completed = true) as tasks_completed
      FROM voice_entries 
      WHERE user_id = ${session.user.id} 
        AND created_at >= NOW() - INTERVAL '${days} days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;

    // Get upcoming reminders
    const upcomingReminders = await sql`
      SELECT 
        id,
        title,
        content,
        due_date,
        priority
      FROM voice_entries 
      WHERE user_id = ${session.user.id} 
        AND type = 'reminder'
        AND due_date IS NOT NULL
        AND due_date >= CURRENT_TIMESTAMP
        AND completed = false
      ORDER BY due_date ASC
      LIMIT 5
    `;

    // Get insights from recent patterns (mock AI insights for now)
    const insights = [
      "You're most productive on Tuesday mornings",
      `Task completion rate improved by 15% this ${period}`,
      "You capture more ideas when working from home",
    ];

    return Response.json({
      period,
      stats: {
        // Today's stats for home screen
        tasksCompleted: parseInt(todayData.tasks_completed) || 0,
        totalTasks: parseInt(todayData.total_tasks) || 0,
        reflectionsAdded: parseInt(todayData.reflections_added) || 0,
        ideasCaptured: parseInt(todayData.ideas_captured) || 0,
        remindersSet: parseInt(todayData.reminders_set) || 0,
        totalEntries: parseInt(todayData.total_entries) || 0,
        // Period stats for analytics
        periodTotalEntries: parseInt(stats.total_entries),
        periodTasksCompleted: parseInt(stats.tasks_completed),
        periodTotalTasks: parseInt(stats.total_tasks),
        averagePerDay: parseFloat((stats.total_entries / days).toFixed(1)),
        productivityScore,
        avgConfidence: stats.avg_confidence
          ? Math.round(stats.avg_confidence)
          : null,
      },
      categoryBreakdown: categoryResult.map((row) => ({
        type: row.type,
        count: parseInt(row.count),
        percentage: parseInt(row.percentage),
      })),
      dailyTrends: dailyResult,
      upcomingReminders: upcomingReminders.map((row) => ({
        id: row.id,
        title: row.title,
        content: row.content,
        dueDate: row.due_date,
        priority: row.priority,
      })),
      insights,
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return Response.json(
      { error: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
}

// Generate AI insights for user productivity patterns
export async function POST(request) {
  try {
    const body = await request.json();
    const { user_id = "test-user" } = body;

    // Get recent entries for analysis
    const entries = await sql`
      SELECT type, title, content, completed, priority, created_at, tags
      FROM voice_entries 
      WHERE user_id = ${user_id} 
        AND created_at >= NOW() - INTERVAL '30 days'
      ORDER BY created_at DESC
      LIMIT 50
    `;

    if (entries.length === 0) {
      return Response.json({
        insights: ["Add more entries to get personalized insights!"],
        confidence: 0,
      });
    }

    // Analyze patterns with ChatGPT
    const analysisResponse = await fetch(
      "/integrations/chat-gpt/conversationgpt4",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content: `You are a productivity coach analyzing a user's voice entries. Provide 3-5 specific, actionable insights about their patterns, productivity, and areas for improvement. 

Focus on:
- Task completion patterns
- Most productive times/days
- Reflection frequency and quality
- Idea generation trends
- Time management insights

Be encouraging and specific. Format as an array of insight strings.`,
            },
            {
              role: "user",
              content: `Analyze these recent productivity entries: ${JSON.stringify(entries.slice(0, 20))}`,
            },
          ],
          json_schema: {
            name: "productivity_insights",
            schema: {
              type: "object",
              properties: {
                insights: {
                  type: "array",
                  items: {
                    type: "string",
                  },
                  minItems: 3,
                  maxItems: 5,
                },
                confidence: {
                  type: "number",
                  minimum: 0,
                  maximum: 100,
                },
              },
              required: ["insights", "confidence"],
              additionalProperties: false,
            },
          },
        }),
      },
    );

    if (!analysisResponse.ok) {
      throw new Error(`AI insights failed: ${analysisResponse.status}`);
    }

    const analysisData = await analysisResponse.json();
    const insights = JSON.parse(analysisData.choices[0].message.content);

    return Response.json(insights);
  } catch (error) {
    console.error("Error generating insights:", error);
    return Response.json({
      insights: [
        "Keep capturing your thoughts - patterns will emerge!",
        "Try setting specific times for voice entries",
        "Review your completed tasks to build momentum",
      ],
      confidence: 50,
    });
  }
}
