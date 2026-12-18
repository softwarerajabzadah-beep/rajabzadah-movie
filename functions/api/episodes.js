export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const seasonId = Number(url.searchParams.get("season_id"));

  if (!Number.isInteger(seasonId) || seasonId < 1) {
    return Response.json({
      success: false,
      error: "شناسه فصل معتبر نیست."
    }, { status: 400 });
  }

  try {
    const result = await env.DB.prepare(
      "SELECT * FROM episodes WHERE season_id = ? ORDER BY episode_number ASC"
    ).bind(seasonId).all();

    return Response.json({
      success: true,
      episodes: result.results
    });
  } catch {
    return Response.json({
      success: false,
      error: "خطا در دریافت قسمت‌ها."
    }, { status: 500 });
  }
}
