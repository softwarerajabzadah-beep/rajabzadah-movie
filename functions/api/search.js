export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q");

  if (!query || query.trim().length < 2) {
    return Response.json({
      success: true,
      movies: []
    });
  }

  const result = await env.DB.prepare(
    "SELECT * FROM movies WHERE title LIKE ? ORDER BY id DESC LIMIT 50"
  ).bind(`%${query.trim()}%`).all();

  return Response.json({
    success: true,
    movies: result.results
  });
}
