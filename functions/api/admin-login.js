
function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) {
      return Response.json(
        { success: false, error: "تنظیمات امنیتی کامل نیست" },
        { status: 500 }
      );
    }

    const data = await request.json();

    if (
      typeof data.password !== "string" ||
      data.password.length > 200 ||
      data.password !== env.ADMIN_PASSWORD
    ) {
      return Response.json(
        { success: false, error: "رمز مدیر اشتباه است" },
        { status: 401 }
      );
    }

    const remember = data.remember === true;
    const maxAge = remember ? 2592000 : 28800;
    const expires = Math.floor(Date.now() / 1000) + maxAge;

    const payload = toBase64Url(
      new TextEncoder().encode(JSON.stringify({
        role: "admin",
        exp: expires
      }))
    );

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(payload)
    );

    const token = payload + "." +
      toBase64Url(new Uint8Array(signature));

    return Response.json(
      { success: true, message: "ورود موفقانه بود" },
      {
        headers: {
          "Set-Cookie":
            `admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`
        }
      }
    );

  } catch {
    return Response.json(
      { success: false, error: "درخواست نامعتبر است" },
      { status: 400 }
    );
  }
}
