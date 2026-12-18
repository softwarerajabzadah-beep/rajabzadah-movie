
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
    const series_id = Number(data.series_id);
    const season_number = Number(data.season_number);
    const title = (data.title || "").trim();

    if (
      !Number.isInteger(series_id) || series_id < 1 ||
      !Number.isInteger(season_number) || season_number < 1
    ) {
      return Response.json(
        { success: false, error: "شماره سریال یا فصل نامعتبر است" },
        { status: 400 }
      );
    }

    const series = await env.DB.prepare(
      "SELECT id FROM series WHERE id = ?"
    ).bind(series_id).first();

    if (!series) {
      return Response.json(
        { success: false, error: "سریال پیدا نشد" },
        { status: 404 }
      );
    }

    const result = await env.DB.prepare(
      `INSERT INTO seasons (series_id, season_number, title)
       VALUES (?, ?, ?)`
    ).bind(
      series_id,
      season_number,
      title || `فصل ${season_number}`
    ).run();

    return Response.json({
      success: true,
      message: "فصل موفقانه ثبت شد",
      id: result.meta.last_row_id
    });

  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
