export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const seriesId = Number(url.searchParams.get("series_id"));

  if (!Number.isInteger(seriesId) || seriesId < 1) {
    return Response.json({
      success: false,
      error: "شناسه سریال معتبر نیست."
    }, { status: 400 });
  }

  try {
    const result = await env.DB.prepare(
      "SELECT * FROM seasons WHERE series_id = ? ORDER BY season_number ASC"
    ).bind(seriesId).all();

    return Response.json({
      success: true,
      seasons: result.results
    });
  } catch {
    return Response.json({
      success: false,
      error: "خطا در دریافت فصل‌ها."
    }, { status: 500 });
  }
}
