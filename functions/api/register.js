async function hashPassword(password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256"
    },
    key,
    256
  );

  const toHex = bytes =>
    Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");

  return `pbkdf2$100000$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();
    const username = String(data.username || "").trim();
    const email = String(data.email || "").trim().toLowerCase();
    const password = String(data.password || "");

    if (username.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return Response.json({
        success: false,
        error: "نام کاربری، ایمیل معتبر و رمز حداقل ۸ حرفی لازم است."
      }, { status: 400 });
    }

    const columns = await env.DB.prepare(
      "PRAGMA table_info(users)"
    ).all();

    const names = columns.results.map(c => c.name);

    if (!names.includes("username") ||
        !names.includes("email") ||
        !names.includes("password_hash")) {
      return Response.json({
        success: false,
        error: "ساختار جدول users با کد ثبت‌نام مطابقت ندارد."
      }, { status: 500 });
    }

    const exists = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1"
    ).bind(email, username).first();

    if (exists) {
      return Response.json({
        success: false,
        error: "این ایمیل یا نام کاربری قبلاً ثبت شده است."
      }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    await env.DB.prepare(
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)"
    ).bind(username, email, passwordHash).run();

    return Response.json({
      success: true,
      message: "ثبت‌نام موفقانه انجام شد."
    });
  } catch (error) {
    return Response.json({
      success: false,
      error: "ثبت‌نام انجام نشد."
    }, { status: 500 });
  }
}
