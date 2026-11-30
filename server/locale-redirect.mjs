// @ts-check
/**
 * Sprache beim Einstieg von außen, auf dem Server: Kommt jemand über einen
 * geteilten Link, ein Lesezeichen oder den App-Start auf eine Seite in einer
 * anderen Sprache als der eigenen, gibt es ein 302 auf dieselbe Seite in der
 * richtigen Sprache (Regel: src/i18n/entry-locale.mjs).
 *
 * Läuft im Start-Wrapper (server/index.mjs) vor dem Astro-Handler: Der Route
 * Cache liegt um die Astro-Middleware herum, bei einem Treffer liefe sie gar
 * nicht. Unter `astro dev` gibt es nur die Umleitung im Browser
 * (i18n/preference.ts, `localeBoot`).
 *
 * - Nur Navigationen (`Sec-Fetch-Mode: navigate`), nur Seiten, nie /api,
 *   /admin, Assets oder Dateien mit Endung.
 * - „Von außen“ = kein Referer von dieser Website. `Sec-Fetch-Site` reicht
 *   nicht: Leitet der Service Worker die Navigation weiter, steht dort
 *   `same-origin`, der Referer bleibt dagegen der ursprüngliche.
 * - Die Browsersprache zählt nur, wenn der Browser `Sec-Fetch-Mode` schickt:
 *   Crawler schicken es nicht und sollen jede Sprachfassung sehen
 *   (hreflang). Ein Cookie haben sie ohnehin nicht.
 */
import { entryRedirect } from "../src/i18n/entry-locale.mjs";
import { LEGAL_PATHS, LOCALE_CODES } from "../src/i18n/locale-codes.mjs";

const COOKIE = /(?:^|;\s*)speisly-locale=([a-z]{2})(?:;|$)/;
const NOT_A_PAGE = /^\/(_|api\/|admin(\/|$)|img\/|og\/)|\.[a-z0-9]+$/i;

/**
 * `Accept-Language` nach Gewicht sortiert, ohne `q=0` und `*`
 * @param {string | undefined} header
 * @returns {string[]}
 */
export function acceptedLanguages(header) {
  if (!header) {
    return [];
  }
  return header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.trim(), q: q ? Number(q.slice(2)) : 1, index };
    })
    .filter(({ tag, q }) => tag && tag !== "*" && q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index)
    .map(({ tag }) => tag);
}

/**
 * Referer von dieser Website (Host der Anfrage oder von SITE_URL)
 * @param {import("node:http").IncomingHttpHeaders} headers
 * @param {string | undefined} siteUrl
 */
function hasInternalReferer(headers, siteUrl) {
  const referer = headers.referer;
  if (!referer) {
    return false;
  }
  let host;
  try {
    host = new URL(referer).host;
  } catch {
    return false;
  }
  const own = [headers.host, headers["x-forwarded-host"]].flat();
  if (siteUrl) {
    try {
      own.push(new URL(siteUrl).host);
    } catch {
      // ungültige SITE_URL: prüft env.mjs beim Start
    }
  }
  return own.includes(host);
}

/**
 * @param {Pick<import("node:http").IncomingMessage, "method" | "url" | "headers">} req
 * @param {string | undefined} siteUrl
 * @returns {string | null} Ziel für `Location`, `null` = keine Umleitung
 */
export function localeRedirect(req, siteUrl) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return null;
  }
  const mode = req.headers["sec-fetch-mode"];
  if (mode && mode !== "navigate") {
    return null;
  }
  const url = req.url ?? "/";
  const queryAt = url.indexOf("?");
  const pathname = queryAt === -1 ? url : url.slice(0, queryAt);
  const search = queryAt === -1 ? "" : url.slice(queryAt);
  const first = pathname.split("/")[1] ?? "";
  const bare = LOCALE_CODES.includes(/** @type {never} */ (first))
    ? pathname.slice(first.length + 1) || "/"
    : pathname;
  if (NOT_A_PAGE.test(bare) || hasInternalReferer(req.headers, siteUrl)) {
    return null;
  }
  const chosen = COOKIE.exec(req.headers.cookie ?? "")?.[1] ?? null;
  const languages =
    mode === "navigate"
      ? acceptedLanguages(req.headers["accept-language"])
      : [];
  const target = entryRedirect(
    { pathname, chosen, languages },
    { locales: LOCALE_CODES, legalPaths: LEGAL_PATHS }
  );
  return target === null ? null : target + search;
}
