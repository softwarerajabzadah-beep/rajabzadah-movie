
import { isAdmin } from "./_admin-auth.js";

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function onRequestPost({ request, env }) {
  try {
    if (!(await isAdmin(request, env))) {
      return Response.json({ success: false, error: "اجازه دسترسی ندارید" }, { status: 401 });
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const challengeText = base64url(challenge);

    const cookie = [
      `passkey_challenge=${challengeText}`,
      "HttpOnly",
      "Secure",
      "SameSite=Strict",
      "Path=/",
      "Max-Age=300"
    ].join("; ");

    return Response.json({
      success: true,
      options: {
        challenge: challengeText,
        rp: {
          name: "RAJABZADAH MOVIE",
          id: new URL(request.url).hostname
        },
        user: {
          id: base64url(new TextEncoder().encode("rajabzadah-admin")),
          name: "admin",
          displayName: "مدیر RAJABZADAH MOVIE"
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 }
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          residentKey: "required",
          userVerification: "required"
        },
        timeout: 60000,
        attestation: "none"
      }
    }, {
      headers: { "Set-Cookie": cookie }
    });

  } catch (error) {
    return Response.json({ success: false, error: error.message }, { status: 500 });
  }
}
