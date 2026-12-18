export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const movieId = Number(url.searchParams.get("movie_id"));

  if (!Number.isInteger(movieId) || movieId < 1) {
    return Response.json({ success: false, error: "شناسه فلم نامعتبر است." }, { status: 400 });
  }

  const result = await env.DB.prepare(
    `SELECT comments.id, comments.content, comments.created_at,
            users.username
     FROM comments
     JOIN users ON users.id = comments.user_id
     WHERE comments.movie_id = ?
     ORDER BY comments.id DESC
     LIMIT 100`
  ).bind(movieId).all();

  return Response.json({ success: true, comments: result.results });
}

export async function onRequestPost() {
  return Response.json({
    success: false,
    error: "برای ثبت نظر ابتدا باید سیستم نشست امن کاربران ساخته شود."
  }, { status: 401 });
}
