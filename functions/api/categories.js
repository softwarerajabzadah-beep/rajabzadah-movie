export async function onRequestGet({ env }) {
  try {
    const result = await env.DB.prepare(
      "SELECT * FROM categories ORDER BY name ASC"
    ).all();

    return Response.json({
      success: true,
      categories: result.results
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: "خطا در دریافت دسته‌بندی‌ها"
    }, { status: 500 });
  }
}
