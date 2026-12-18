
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

    const season_id = Number(data.season_id);
    const episode_number = Number(data.episode_number);
    const title = (data.title || "").trim();
    const description = data.description || "";
    const video_url = (data.video_url || "").trim();
    const duration = data.duration ? Number(data.duration) : null;

    if (
      !Number.isInteger(season_id) || season_id < 1 ||
      !Number.isInteger(episode_number) || episode_number < 1 ||
      !title || !video_url
    ) {
      return Response.json(
        { success: false, error: "شماره فصل، شماره قسمت، نام و لینک ویدیو ضروری است" },
        { status: 400 }
      );
    }

    if (
      duration !== null &&
      (!Number.isInteger(duration) || duration < 1)
    ) {
      return Response.json(
        { success: false, error: "مدت زمان نامعتبر است" },
        { status: 400 }
      );
    }

    const season = await env.DB.prepare(
      "SELECT id FROM seasons WHERE id = ?"
    ).bind(season_id).first();

    if (!season) {
      return Response.json(
        { success: false, error: "فصل پیدا نشد" },
        { status: 404 }
      );
    }

    const result = await env.DB.prepare(
      `INSERT INTO episodes
       (season_id, episode_number, title, description, video_url, duration)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(
      season_id,
      episode_number,
      title,
      description,
      video_url,
      duration
    ).run();

    return Response.json({
      success: true,
      message: "قسمت موفقانه ثبت شد",
      id: result.meta.last_row_id
    });

  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
