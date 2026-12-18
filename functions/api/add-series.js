
import { isAdmin } from "./_admin-auth.js";

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isAdmin(request, env))) {
      return Response.json(
        { success: false, error: "اجازه دسترسی ندارید" },
        { status: 401 }
      );
    }

    const data = await request.json();

    if (!data.title || typeof data.title !== "string" || !data.title.trim()) {
      return Response.json(
        { success: false, error: "نام سریال ضروری است" },
        { status: 400 }
      );
    }

    const title = data.title.trim();
    const description = data.description || "";
    const poster_url = data.poster_url || "";
    const release_year = data.release_year ? Number(data.release_year) : null;
    const country = data.country || "";
    const language = data.language || "";

    if (
      release_year !== null &&
      (!Number.isInteger(release_year) || release_year < 1888 || release_year > 2100)
    ) {
      return Response.json(
        { success: false, error: "سال انتشار نامعتبر است" },
        { status: 400 }
      );
    }

    const baseSlug = title.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "series";

    const slug = `${baseSlug}-${Date.now()}`;

    const result = await env.DB.prepare(
      `INSERT INTO series
       (title, slug, description, poster_url, release_year, country, language)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      title, slug, description, poster_url,
      release_year, country, language
    ).run();

    return Response.json({
      success: true,
      message: "سریال موفقانه ثبت شد",
      id: result.meta.last_row_id
    });

  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
