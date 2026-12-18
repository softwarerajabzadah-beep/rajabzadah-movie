
import { isAdmin } from "./_admin-auth.js";
import { verifyRegistrationResponse } from "@simplewebauthn/server";

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const item = cookies.split(";").find(x => x.trim().startsWith(name + "="));
  return item ? item.trim().slice(name.length + 1) : null;
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isAdmin(request, env))) {
      return Response.json(
        { success: false, error: "اجازه دسترسی ندارید" },
        { status: 401 }
      );
    }

    const challenge = getCookie(request, "passkey_challenge");

    if (!challenge) {
      return Response.json(
        { success: false, error: "درخواست ثبت منقضی شده است" },
        { status: 400 }
      );
    }

    const data = await request.json();
    const host = new URL(request.url).hostname;

    const verification = await verifyRegistrationResponse({
      response: data.response,
      expectedChallenge: challenge,
      expectedOrigin: `https://${host}`,
      expectedRPID: host,
      requireUserVerification: true
    });

    if (!verification.verified || !verification.registrationInfo) {
      return Response.json(
        { success: false, error: "ثبت اثر انگشت تأیید نشد" },
        { status: 400 }
      );
    }

    const credential = verification.registrationInfo.credential;

    await env.DB.prepare(`
      INSERT INTO admin_passkeys
      (credential_id, public_key, counter)
      VALUES (?, ?, ?)
    `).bind(
      credential.id,
      base64url(credential.publicKey),
      credential.counter
    ).run();

    return Response.json(
      { success: true, message: "اثر انگشت با موفقیت ثبت شد" },
      {
        headers: {
          "Set-Cookie":
            "passkey_challenge=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0"
        }
      }
    );

  } catch (error) {
    return Response.json(
      { success: false, error: "خطا در ثبت اثر انگشت" },
      { status: 400 }
    );
  }
}
