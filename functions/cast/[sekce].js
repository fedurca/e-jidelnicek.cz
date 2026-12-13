import { cookieHeader, readCookies } from "../_lib/access.js";
import { loadSchool } from "../_lib/edookit.js";
import { AppError, currentBoard } from "../_lib/service.js";
import { schoolPages } from "../_lib/school-render.js";
import { BUILD, flashText, obedyFragment, problemText } from "../_lib/render.js";

const PARTS = new Set(["zpravy", "rozvrhy", "hodnoceni", "obedy", "platby", "debug"]);

function secure(request) {
  return new URL(request.url).protocol === "https:";
}

export async function onRequestGet({ request, env, data, params }) {
  const sekce = params.sekce;
  if (!PARTS.has(sekce)) return new Response("Neznámá část.", { status: 404, headers: { "cache-control": "no-store" } });
  const url = new URL(request.url);
  const existing = readCookies(request).obed_csrf || "";
  const csrf = existing || crypto.randomUUID();
  const headers = new Headers({ "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  if (!existing) headers.append("set-cookie", cookieHeader("obed_csrf", csrf, { secure: secure(request) }));
  try {
    if (sekce === "debug") {
      return new Response(schoolPages({ calls: data?.runtimeCalls || [] }, { build: BUILD }).debug, { headers });
    }
    if (sekce === "obedy") {
      const { board } = await currentBoard(env, data);
      return new Response(obedyFragment(board, csrf, flashText(url, board)), { headers });
    }
    const school = await loadSchool(env, data, sekce);
    if (data?.runtimeCalls?.length) school.calls = [...data.runtimeCalls, ...(school.calls || [])];
    const html = schoolPages(school, { build: BUILD })[sekce] || `<p>${problemText("jidelna")}</p>`;
    return new Response(html, { status: school.transient ? 503 : 200, headers });
  } catch (error) {
    const code = error instanceof AppError ? error.code : "canteen";
    const text = code === "credentials"
      ? "V nastavení chybí e-mail nebo heslo do jídelny."
      : code === "login"
        ? "Jídelna přihlášení odmítla."
        : "Teď se to nepodařilo načíst.";
    const status = code === "credentials" || code === "login" ? 200 : 503;
    return new Response(`<p class="school-meta">${text}</p>`, { status, headers });
  }
}
