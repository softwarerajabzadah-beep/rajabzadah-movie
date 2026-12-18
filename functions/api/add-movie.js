export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();

    if (!data.title) {
      return Response.json(
        { success: false, error: "عنوان فلم ضروری است" },
        { status: 400 }
      );
    }

    const result = await env.DB.prepare(
      "INSERT INTO movies (title, description) VALUES (?, ?)"
    ).bind(
      data.title,
      data.description || ""
    ).run();

    return Response.json({
      success: true,
      message: "فلم موفقانه اضافه شد",
      id: result.meta.last_row_id
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}
