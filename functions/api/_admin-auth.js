
function fromBase64Url(value) {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  return Uint8Array.from(
    atob(padded),
    c => c.charCodeAt(0)
  );
}

export async function isAdmin(request, env) {
  try {
    if (!env.SESSION_SECRET) return false;

    const cookie = request.headers.get("Cookie") || "";
    const match = cookie.match(/(?:^|;\s*)admin_session=([^;]+)/);
    if (!match) return false;

    const parts = match[1].split(".");
    if (parts.length !== 2) return false;

    const [payload, signature] = parts;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(env.SESSION_SECRET),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(payload)
    );

    if (!valid) return false;

    const session = JSON.parse(
      new TextDecoder().decode(fromBase64Url(payload))
    );

    return session.role === "admin" &&
      Number.isInteger(session.exp) &&
      session.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
