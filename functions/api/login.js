async function verifyPassword(password, stored) {
  const parts = stored.split("$");

  if (parts.length !== 4 || parts[0] !== "pbkdf2" || parts[1] !== "100000") {
    return false;
  }

  const fromHex = hex =>
    new Uint8Array(hex.match(/.{2}/g).map(x => parseInt(x, 16)));

  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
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

  const actual = new Uint8Array(bits);

  return actual.length === expected.length &&
    actual.every((b, i) => b === expected[i]);
}

export async function onRequestPost({ request, env }) {
  try {
    const data = await request.json();
    const email = String(data.email || "").trim().toLowerCase();
    const password = String(data.password || "");

    if (!email || !password) {
      return Response.json({
        success: false,
        error: "ایمیل و رمز عبور ضروری است."
      }, { status: 400 });
    }

    const user = await env.DB.prepare(
      "SELECT id, username, email, password_hash FROM users WHERE email = ? LIMIT 1"
    ).bind(email).first();

    if (!user || !await verifyPassword(password, user.password_hash)) {
      return Response.json({
        success: false,
        error: "ایمیل یا رمز عبور اشتباه است."
      }, { status: 401 });
    }

    return Response.json({
      success: true,
      message: "ورود موفقانه بود.",
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch {
    return Response.json({
      success: false,
      error: "خطا در ورود."
    }, { status: 500 });
  }
}
