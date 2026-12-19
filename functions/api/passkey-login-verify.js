
import { verifyAuthenticationResponse } from "@simplewebauthn/server";

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const item = cookies.split(";").find(x => x.trim().startsWith(name + "="));
  return item ? item.trim().slice(name.length + 1) : null;
}

function decodeBase64url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function encodeBase64url(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.SESSION_SECRET) {
      return Response.json(
        { success: false, error: "تنظیمات امنیتی ناقص است" },
        { status: 500 }
      );
    }

    const challenge = getCookie(request, "passkey_challenge");
    if (!challenge) {
      return Response.json(
        { success: false, error: "درخواست منقضی شده است" },
        { status: 400 }
      );
    }

    const data = await request.json();
    const response = data.response;
    const host = new URL(request.url).hostname;

    if (!response?.id) {
      return Response.json(
        { success: false, error: "اطلاعات ورود نامعتبر است" },
        { status: 400 }
      );
    }

    const row = await env.DB.prepare(
      "SELECT * FROM admin_passkeys WHERE credential_id = ?"
    ).bind(response.id).first();

    if (!row) {
      return Response.json(
        { success: false, error: "اثر انگشت ثبت‌شده پیدا نشد" },
        { status: 404 }
      );
    }

    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: `https://${host}`,
      expectedRPID: host,
      credential: {
        id: row.credential_id,
        publicKey: decodeBase64url(row.public_key),
        counter: row.counter
      },
      requireUserVerification: true
    });

    if (!verification.verified) {
      return Response.json(
        { success: false, error: "تأیید ورود ناموفق بود" },
        { status: 401 }
      );
    }

    await env.DB.prepare(
      "UPDATE admin_passkeys SET counter = ? WHERE credential_id = ?"
    ).bind(
      verification.authenticationInfo.newCounter,
      row.credential_id
    ).run();

    const maxAge = 28800;
    const expires = Math.floor(Date.now() / 1000) + maxAge;

    const payload = encodeBase64url(
      new TextEncoder().encode(
        JSON.stringify({ role: "admin", exp: expires })
      )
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
      encodeBase64url(new Uint8Array(signature));

    const headers = new Headers();
    headers.append(
      "Set-Cookie",
      `admin_session=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`
    );
    headers.append(
      "Set-Cookie",
      "passkey_challenge=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
    );

    return Response.json(
      { success: true, message: "ورود موفقانه بود" },
      { headers }
    );

  } catch (error) {
    return Response.json(
      { success: false, error: "خطا در تأیید ورود" },
      { status: 400 }
    );
  }
}
