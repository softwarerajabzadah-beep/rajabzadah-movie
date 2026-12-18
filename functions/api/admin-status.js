
import { isAdmin } from "./_admin-auth.js";

export async function onRequestGet({ request, env }) {
  const loggedIn = await isAdmin(request, env);

  return Response.json({
    success: true,
    loggedIn
  });
}
