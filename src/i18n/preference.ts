import type { entryRedirect } from "./entry-locale.mjs";

/**
 * Gewählte Sprache: Cookie `speisly-locale`, gesetzt über die Sprachwahl im
 * Kopf (components/layout/language-menu.astro) oder den Hinweis „gibt es auch
 * auf …“. Ein Cookie statt localStorage, damit schon der Server beim
 * Einstieg von außen umleiten kann (server/locale-redirect.mjs), bevor eine
 * Seite gerendert oder aus dem Route Cache geholt wird. `localeBoot` ist das
 * Netz darunter für Seiten, die gar nicht beim Server ankommen (Service
 * Worker, bfcache) und für `astro dev`.
 */
export const LOCALE_COOKIE = "speisly-locale";
/** Hinweis „gibt es auch auf …“ geschlossen (localStorage) */
export const SUGGESTION_DISMISSED_KEY = "speisly-locale-hint";

const LOCALE_COOKIE_VALUE = /(?:^|;\s*)speisly-locale=([a-z]{2})(?:;|$)/;
const ONE_YEAR = 365 * 24 * 60 * 60;

/** Gewählte Sprache oder `null` */
export function chosenLocale(): string | null {
  return LOCALE_COOKIE_VALUE.exec(document.cookie)?.[1] ?? null;
}

export function saveLocale(locale: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API fehlt in Safari/Firefox
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`;
}

/**
 * Inline-Script im <head> jeder Seite, vor dem ersten Paint:
 *
 * - Einstieg von außen (kein Referer von hier): Seite in der gewählten
 *   Sprache öffnen. Meist hat das schon der Server erledigt; hier kommen
 *   Seiten an, die der Service Worker aus dem Cache liefert.
 * - Über Zurück/Vor geöffnet (auch aus dem bfcache), inzwischen aber eine
 *   andere Sprache gewählt: dieselbe Seite in dieser Sprache.
 * - Wahl aus localStorage (bis 0.2.0) einmal ins Cookie übernehmen.
 *
 * Die Browsersprache zählt hier nicht (nur auf dem Server): Crawler rendern
 * JavaScript und sollen jede Sprachfassung sehen. Navigationen innerhalb der
 * Seite bleiben, wie sie sind. In sich geschlossen (wird per toString
 * eingebettet), `redirect`: entry-locale.mjs, ebenfalls per toString.
 */
export function localeBoot(
  locales: string[],
  legalPaths: string[],
  redirect: typeof entryRedirect
) {
  const read = () =>
    // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
    /(?:^|;\s*)speisly-locale=([a-z]{2})(?:;|$)/.exec(document.cookie)?.[1] ??
    null;
  const follow = () => {
    const target = redirect(
      { pathname: location.pathname, chosen: read(), languages: [] },
      { locales, legalPaths }
    );
    if (target) {
      location.replace(target + location.search + location.hash);
    }
  };
  try {
    const stored = localStorage.getItem("speisly-locale");
    if (stored !== null) {
      if (!read() && locales.includes(stored)) {
        const secure = location.protocol === "https:" ? "; Secure" : "";
        // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API fehlt in Safari/Firefox
        document.cookie = `speisly-locale=${stored}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
      }
      localStorage.removeItem("speisly-locale");
    }
  } catch {
    // kein Speicher: nichts zu übernehmen
  }
  try {
    const [navigation] = performance.getEntriesByType("navigation") as
      | PerformanceNavigationTiming[]
      | [];
    const external =
      !document.referrer ||
      new URL(document.referrer).origin !== location.origin;
    if (external || navigation?.type === "back_forward") {
      follow();
    }
  } catch {
    // Seite bleibt
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      follow();
    }
  });
}

/**
 * Sprache wechseln (Sprachwahl im Kopf, Hinweis „gibt es auch auf …“): Wahl
 * merken und die Seite **ersetzen** statt einen neuen History-Eintrag
 * anzulegen. Sonst führte „Zurück“ auf dieselbe Seite in der alten Sprache.
 * Mit Modifier-Taste (neuer Tab) bleibt es ein normaler Link.
 */
export function switchLocaleOnClick(link: HTMLAnchorElement, locale: string) {
  link.addEventListener("click", (event) => {
    saveLocale(locale);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    location.replace(link.href);
  });
}
