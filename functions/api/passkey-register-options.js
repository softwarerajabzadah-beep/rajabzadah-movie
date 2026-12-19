
import { isAdmin } from "./_admin-auth.js";
import { generateRegistrationOptions } from "@simplewebauthn/server";

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isAdmin(request, env))) {
      return Response.json({
        success: false,
        error: "ابتدا وارد پنل مدیریت شوید"
      }, { status: 401 });
    }

    const host = new URL(request.url).hostname;

    const options = await generateRegistrationOptions({
      rpName: "RAJABZADAH MOVIE",
      rpID: host,
      userID: new TextEncoder().encode("rajabzadah-admin"),
      userName: "admin",
      userDisplayName: "مدیر RAJABZADAH MOVIE",
      attestationType: "none",
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "required",
        userVerification: "required"
      },
      supportedAlgorithmIDs: [-7, -257],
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
      error: "آماده‌سازی ثبت اثر انگشت ناموفق بود"
    }, { status: 500 });
  }
}
