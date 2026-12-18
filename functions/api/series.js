export async function onRequestGet({ env }) {
  try {
    const result = await env.DB.prepare(
      "SELECT * FROM series ORDER BY id DESC"
    ).all();

    return Response.json({
      success: true,
      series: result.results
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: "خطا در دریافت سریال‌ها"
    }, { status: 500 });
  }
}
