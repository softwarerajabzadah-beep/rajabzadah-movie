export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get("id");

  if (!id || !/^\d+$/.test(id)) {
    return Response.json(
      { success: false, error: "شناسه فلم معتبر نیست" },
      { status: 400 }
    );
  }

  const movie = await env.DB.prepare(
    "SELECT * FROM movies WHERE id = ?"
  ).bind(Number(id)).first();

  if (!movie) {
    return Response.json(
      { success: false, error: "فلم پیدا نشد" },
      { status: 404 }
    );
  }

  return Response.json({
    success: true,
    movie
  });
}
