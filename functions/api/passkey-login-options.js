
import { generateAuthenticationOptions } from "@simplewebauthn/server";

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
        id: item.credential_id,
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
      error: "آماده‌سازی ورود با اثر انگشت ناموفق بود"
    }, { status: 500 });
  }
}
