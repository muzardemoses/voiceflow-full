import sql from "@/app/api/utils/sql";

// Get a single voice entry
export async function GET(request, { params }) {
  try {
    const { id } = params;

    if (!id) {
      return Response.json({ error: "Entry ID is required" }, { status: 400 });
    }

    const result = await sql`
      SELECT * FROM voice_entries 
      WHERE id = ${id}
    `;

    if (result.length === 0) {
      return Response.json({ error: "Entry not found" }, { status: 404 });
    }

    return Response.json({ entry: result[0] });
  } catch (error) {
    console.error("Error fetching voice entry:", error);
    return Response.json(
      { error: "Failed to fetch voice entry" },
      { status: 500 },
    );
  }
}

// Update a voice entry
export async function PUT(request, { params }) {
  try {
    const { id } = params;
    const body = await request.json();

    if (!id) {
      return Response.json({ error: "Entry ID is required" }, { status: 400 });
    }

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramIndex = 1;

    const allowedFields = [
      "type",
      "title",
      "content",
      "transcription",
      "audio_url",
      "completed",
      "priority",
      "due_date",
      "tags",
      "confidence_score",
    ];

    for (const field of allowedFields) {
      if (body.hasOwnProperty(field)) {
        updates.push(`${field} = $${paramIndex}`);
        values.push(body[field]);
        paramIndex++;
      }
    }

    if (updates.length === 0) {
      return Response.json(
        { error: "No valid fields to update" },
        { status: 400 },
      );
    }

    // Add updated_at
    updates.push(`updated_at = $${paramIndex}`);
    values.push(new Date());
    paramIndex++;

    // Add ID for WHERE clause
    values.push(id);

    const query = `
      UPDATE voice_entries 
      SET ${updates.join(", ")} 
      WHERE id = $${paramIndex} 
      RETURNING *
    `;

    const result = await sql(query, values);

    if (result.length === 0) {
      return Response.json({ error: "Entry not found" }, { status: 404 });
    }

    return Response.json({
      entry: result[0],
      message: "Voice entry updated successfully",
    });
  } catch (error) {
    console.error("Error updating voice entry:", error);
    return Response.json(
      { error: "Failed to update voice entry" },
      { status: 500 },
    );
  }
}

// Delete a voice entry
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    if (!id) {
      return Response.json({ error: "Entry ID is required" }, { status: 400 });
    }

    const result = await sql`
      DELETE FROM voice_entries 
      WHERE id = ${id} 
      RETURNING *
    `;

    if (result.length === 0) {
      return Response.json({ error: "Entry not found" }, { status: 404 });
    }

    return Response.json({
      message: "Voice entry deleted successfully",
      entry: result[0],
    });
  } catch (error) {
    console.error("Error deleting voice entry:", error);
    return Response.json(
      { error: "Failed to delete voice entry" },
      { status: 500 },
    );
  }
}
