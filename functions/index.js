import { shellPage } from "./_lib/render.js";
import { cookieHeader } from "./_lib/access.js";

function secure(request) {
  return new URL(request.url).protocol === "https:";
}

export async function onRequestGet({ request }) {
  const csrf = crypto.randomUUID();
  const headers = new Headers({ "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  headers.append("set-cookie", cookieHeader("obed_csrf", csrf, { secure: secure(request) }));
  return new Response(shellPage(), { headers });
}
