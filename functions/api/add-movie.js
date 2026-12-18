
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

    if (!data.title || typeof data.title !== "string") {
      return Response.json(
        { success: false, error: "عنوان فلم ضروری است" },
        { status: 400 }
      );
    }

    const title = data.title.trim();
    const description =
      typeof data.description === "string"
        ? data.description
        : "";

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "movie";

    const slug = `${baseSlug}-${Date.now()}`;

    const result = await env.DB.prepare(
      "INSERT INTO movies (title, slug, description) VALUES (?, ?, ?)"
    ).bind(title, slug, description).run();

    return Response.json({
      success: true,
      message: "فلم موفقانه اضافه شد",
      id: result.meta.last_row_id
    });
  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
