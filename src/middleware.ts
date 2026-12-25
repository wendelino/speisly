import { SITE_URL } from "astro:env/server";
import { defineMiddleware, sequence } from "astro:middleware";
import { i18nFor } from "@/i18n";
import { isLegalPath, localizePath, splitLocale } from "@/i18n/path";
import { parseDayParam } from "@/lib/dates";
import { isForbiddenCrossSite, originsOf } from "@/server/origin-check";

const DAY_ROUTE = /^\/day\/([^/]+)\/?$/;

const ACTION = /^\/_actions\//;

/**
 * Sprache der Anfrage aus dem URL-Präfix (`/en/…`, Deutsch ohne) als
 * `Astro.locals.i18n` (src/i18n). Actions übernehmen die Sprache der Seite,
 * von der sie kommen (Referer). Server Islands (`/_server-islands/…`) stehen
 * hier auf Deutsch und bekommen die Sprache als Prop: Ihr Cache-Key kennt
 * nur URL und Props, nicht den Referer.
 *
 * Rechtstexte gibt es nur auf Deutsch und Englisch: `/fr/datenschutz` → 302
 * auf `/en/datenschutz`.
 */
const locale = defineMiddleware((context, next) => {
  const pathname = context.url.pathname;
  let { locale: current, path } = splitLocale(pathname);
  if (ACTION.test(pathname)) {
    const referer = context.request.headers.get("referer");
    let refererPath = "/";
    try {
      refererPath = referer ? new URL(referer).pathname : "/";
    } catch {
      // ungültiger Referer: Deutsch
    }
    current = splitLocale(refererPath).locale;
  } else if (isLegalPath(path)) {
    const target = localizePath(path, current);
    if (target !== pathname) {
      return context.redirect(target + context.url.search, 302);
    }
  }
  context.locals.i18n = i18nFor(current);
  return next();
});

/**
 * - /day/heute (alte URL) → 301 auf / (bzw. /en …)
 * - /day/<ungültig oder außerhalb des Fensters> → 404, bevor gerendert wird
 *
 * Auf das leere 404 rendert Astro die 404-Seite unter derselben URL und
 * lässt dabei die Middleware erneut laufen. Dort nicht noch einmal 404
 * antworten, sonst bleibt die Seite leer.
 */
const dayRoute = defineMiddleware((context, next) => {
  if (context.routePattern === "/404") {
    return next();
  }
  const match = DAY_ROUTE.exec(splitLocale(context.url.pathname).path);
  if (match) {
    let param: string;
    try {
      param = decodeURIComponent(match[1]);
    } catch {
      // kaputte Prozent-Kodierung (`/day/%zz`)
      return new Response(null, { status: 404 });
    }
    if (param === "heute") {
      return context.redirect(context.locals.i18n.href("/"), 301);
    }
    if (!parseDayParam(param)) {
      return new Response(null, { status: 404 });
    }
  }
  return next();
});

/**
 * CSRF-Schutz für Formulare statt Astros `checkOrigin`, das hinter dem Proxy
 * jedes Formular ablehnt (src/server/origin-check.ts)
 */
const originCheck = defineMiddleware((context, next) => {
  if (
    !context.isPrerendered &&
    isForbiddenCrossSite(context.request, originsOf(context.url, SITE_URL))
  ) {
    return new Response(
      `Cross-site ${context.request.method} form submissions are forbidden`,
      { status: 403 }
    );
  }
  return next();
});

/**
 * Formular mit abgelaufener Session: kein Redirect zum Login, den blockiert
 * die CSP (`form-action`) auf dem Weg zum Provider und der Klick täte nichts
 */
function sessionExpired(url: URL): Response {
  const params = new URLSearchParams(url.search);
  params.delete("_action");
  const back = params.size > 0 ? `${url.pathname}?${params}` : url.pathname;
  const login = `/admin/login?next=${encodeURIComponent(back)}`;
  return new Response(
    `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Sitzung abgelaufen</title><body style="font-family:system-ui;padding:2rem"><h1>Sitzung abgelaufen</h1><p>Die Änderung wurde nicht gespeichert.</p><p><a href="${login}">Neu anmelden</a></p></body></html>`,
    {
      status: 401,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    }
  );
}

/** Ohne Session erreichbar: der Login selbst */
const ADMIN_PUBLIC = new Set([
  "/admin/login",
  "/admin/callback",
  "/admin/logout",
]);
const ADMIN_ACTION = "/_actions/admin.";

/**
 * /admin und die Admin-Actions nur mit gültiger Session (src/server/admin.ts).
 * Ist sie abgelaufen, wird sie mit dem Refresh-Cookie still erneuert.
 * Antworten dort nie cachen und nicht indexieren.
 */
const adminGuard = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  const isAdmin = path === "/admin" || path.startsWith("/admin/");
  if (!(isAdmin || path.startsWith(ADMIN_ACTION))) {
    return next();
  }
  if (!ADMIN_PUBLIC.has(path)) {
    // erst hier laden: liest Secrets, die beim Prerendern fehlen
    const [admin, { SESSION_COOKIE, REFRESH_COOKIE }] = await Promise.all([
      import("@/server/admin"),
      import("@/server/admin-auth"),
    ]);
    const { adminAuth } = admin;
    let session = await adminAuth?.readSession(
      context.cookies.get(SESSION_COOKIE)?.value
    );
    const refreshCookie = context.cookies.get(REFRESH_COOKIE)?.value;
    if (!session && adminAuth && refreshCookie) {
      const renewed = await adminAuth.refresh(refreshCookie);
      if (renewed.ok) {
        admin.setAdminCookies(context.cookies, renewed);
        session = renewed.profile;
      } else if (renewed.rejected) {
        admin.clearAdminCookies(context.cookies);
      }
    }
    if (!session) {
      if (!isAdmin) {
        return new Response(null, { status: 401 });
      }
      const { method } = context.request;
      if (method !== "GET" && method !== "HEAD") {
        return sessionExpired(context.url);
      }
      const login = `/admin/login?next=${encodeURIComponent(path + context.url.search)}`;
      return context.redirect(login, 302);
    }
    context.locals.admin = session;
  }
  const response = await next();
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
});

/**
 * Browser-Caching für on-demand gerenderte Antworten. Gecacht wird
 * serverseitig (Route Cache, Treffer kosten ~1 ms); der Browser soll HTML
 * immer neu anfragen, damit z. B. eine neue Bewertung sofort sichtbar ist
 * (unveränderte Seiten kosten dank ETag nur ein 304, server/compress.mjs).
 * Hashed Assets (/_astro/*) und prerenderte Seiten liefert der Node-Adapter
 * mit eigenen Headern aus, sie laufen nicht durch diese Middleware.
 */
const browserCaching = defineMiddleware(async (context, next) => {
  const response = await next();
  if (context.isPrerendered || response.headers.has("Cache-Control")) {
    return response;
  }
  const path = context.url.pathname;
  const isApi = path.startsWith("/api/") || path.startsWith("/_actions/");
  let cacheControl = "public, max-age=0, must-revalidate";
  if (isApi || context.request.method !== "GET") {
    cacheControl = "no-store";
  } else if (path.startsWith("/_server-islands/")) {
    // Island-URLs enthalten die (verschlüsselten) Props, der Inhalt ändert
    // sich nur durch den Sync: eine Stunde Browser-Cache spart den Request
    // beim erneuten Öffnen eines Gerichts
    cacheControl = "public, max-age=3600";
  }
  response.headers.set("Cache-Control", cacheControl);
  return response;
});

export const onRequest = sequence(
  originCheck,
  locale,
  dayRoute,
  adminGuard,
  browserCaching
);
