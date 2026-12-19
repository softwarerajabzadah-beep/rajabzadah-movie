
import { generateAuthenticationOptions } from "@simplewebauthn/server";

function fromBase64url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

export async function onRequestPost({ request, env }) {
  try {
    const host = new URL(request.url).hostname;

    const result = await env.DB.prepare(
      "SELECT credential_id FROM admin_passkeys"
    ).all();

    if (!result.results || result.results.length === 0) {
      return Response.json({
        success: false,
        error: "هنوز هیچ اثر انگشتی ثبت نشده است"
      }, { status: 404 });
    }

    const options = await generateAuthenticationOptions({
      rpID: host,
      allowCredentials: result.results.map(item => ({
        id: fromBase64url(item.credential_id),
        type: "public-key"
      })),
      userVerification: "required",
      timeout: 60000
    });

    return Response.json(
      { success: true, options },
      {
        headers: {
          "Set-Cookie":
            `passkey_challenge=${options.challenge}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=300`
        }
      }
    );

  } catch (error) {
    return Response.json({
      success: false,
      error: "آماده‌سازی ورود ناموفق بود"
    }, { status: 500 });
  }
}
