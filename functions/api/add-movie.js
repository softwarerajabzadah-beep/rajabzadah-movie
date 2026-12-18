
import { isAdmin } from "./_admin-auth.js";

export async function onRequestPost({ request, env }) {
  try {
    const authorized = await isAdmin(request, env);

    if (!authorized) {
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

    const result = await env.DB.prepare(
      "INSERT INTO movies (title, description) VALUES (?, ?)"
    ).bind(
      data.title.trim(),
      typeof data.description === "string"
        ? data.description
        : ""
    ).run();

    return Response.json({
      success: true,
      message: "فلم موفقانه اضافه شد",
      id: result.meta.last_row_id
    });
  } catch (error) {
    return Response.json(
      { success: false, error: "خطا در ثبت فلم" },
      { status: 500 }
    );
  }
}
