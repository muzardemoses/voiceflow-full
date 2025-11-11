import sql from "@/app/api/utils/sql";

// Create a new voice entry
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      user_id = "test-user", // Default for now, replace with auth
      type,
      title,
      content,
      transcription,
      audio_url,
      priority = "medium",
      due_date,
      tags,
    } = body;

    if (!type || !title || !content) {
      return Response.json(
        { error: "Missing required fields: type, title, content" },
        { status: 400 },
      );
    }

    if (!["task", "reflection", "idea", "reminder"].includes(type)) {
      return Response.json(
        { error: "Invalid type. Must be: task, reflection, idea, or reminder" },
        { status: 400 },
      );
    }

    const result = await sql`
      INSERT INTO voice_entries (
        user_id, type, title, content, transcription, audio_url, 
        priority, due_date, tags, created_at
      ) 
      VALUES (
        ${user_id}, ${type}, ${title}, ${content}, ${transcription}, ${audio_url},
        ${priority}, ${due_date}, ${tags || []}, NOW()
      ) 
      RETURNING *
    `;

    return Response.json({
      entry: result[0],
      message: "Voice entry created successfully",
    });
  } catch (error) {
    console.error("Error creating voice entry:", error);
    return Response.json(
      { error: "Failed to create voice entry" },
      { status: 500 },
    );
  }
}

// Get all voice entries for a user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const user_id = searchParams.get("user_id") || "test-user"; // Default for now
    const type = searchParams.get("type");
    const search = searchParams.get("search");
    const completed = searchParams.get("completed");
    const limit = parseInt(searchParams.get("limit")) || 50;
    const offset = parseInt(searchParams.get("offset")) || 0;

    // Build dynamic query
    let query = "SELECT * FROM voice_entries WHERE user_id = $1";
    let params = [user_id];
    let paramIndex = 2;

    if (type && type !== "All") {
      const typeMap = {
        Tasks: "task",
        Journal: "reflection",
        Ideas: "idea",
        Reminders: "reminder",
      };
      const dbType = typeMap[type] || type.toLowerCase();
      query += ` AND type = $${paramIndex}`;
      params.push(dbType);
      paramIndex++;
    }

    if (search) {
      query += ` AND (LOWER(title) LIKE LOWER($${paramIndex}) OR LOWER(content) LIKE LOWER($${paramIndex + 1}))`;
      params.push(`%${search}%`, `%${search}%`);
      paramIndex += 2;
    }

    if (completed !== null && completed !== undefined) {
      query += ` AND completed = $${paramIndex}`;
      params.push(completed === "true");
      paramIndex++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const entries = await sql(query, params);

    return Response.json({ entries });
  } catch (error) {
    console.error("Error fetching voice entries:", error);
    return Response.json(
      { error: "Failed to fetch voice entries" },
      { status: 500 },
    );
  }
}
