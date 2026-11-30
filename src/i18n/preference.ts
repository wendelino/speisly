/**
 * Gewählte Sprache im Browser (localStorage, keine Daten an den Server).
 * Gesetzt über die Sprachwahl im Kopf (components/layout/language-menu.astro).
 */
export const LOCALE_STORAGE_KEY = "speisly-locale";
/** Hinweis „gibt es auch auf …“ geschlossen */
export const SUGGESTION_DISMISSED_KEY = "speisly-locale-hint";

/**
 * Inline-Script im <head> deutscher Seiten: Wer eine andere Sprache gewählt
 * hat und von außen (Lesezeichen, geteilter Link, App-Start) auf eine
 * deutsche Seite kommt, landet vor dem ersten Paint in seiner Sprache.
 * Navigationen innerhalb der Seite bleiben, wie sie sind. In sich
 * geschlossen (wird per toString eingebettet), `prefixes`: alle Sprachen
 * außer Deutsch.
 */
export function localeRedirectBoot(prefixes: string[], legalPaths: string[]) {
  try {
    const chosen = localStorage.getItem("speisly-locale");
    if (!(chosen && prefixes.includes(chosen))) {
      return;
    }
    const internal =
      document.referrer &&
      new URL(document.referrer).origin === location.origin;
    if (internal) {
      return;
    }
    const path = location.pathname;
    // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
    const legal = legalPaths.includes(path.replace(/\/+$/, ""));
    const target = legal ? "en" : chosen;
    location.replace(
      `/${target}${path === "/" ? "" : path}${location.search}${location.hash}`
    );
  } catch {
    // kein Speicher: deutsche Seite
  }
}

/**
 * Sprache wechseln (Sprachwahl im Kopf, Hinweis „gibt es auch auf …“): Wahl
 * merken und die Seite **ersetzen** statt einen neuen History-Eintrag
 * anzulegen. Sonst führte „Zurück“ auf dieselbe Seite in der alten Sprache.
 * Mit Modifier-Taste (neuer Tab) bleibt es ein normaler Link.
 */
export function switchLocaleOnClick(link: HTMLAnchorElement, locale: string) {
  link.addEventListener("click", (event) => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // kein Speicher: Wahl gilt nur über die URL
    }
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

/**
 * Inline-Script im <head> jeder Seite: Wird sie über Zurück/Vor geöffnet
 * (Zurück-Button der Seite, Browser, Wischgeste; auch aus dem bfcache) und
 * ist inzwischen eine andere Sprache gewählt, ersetzt sie sich durch
 * dieselbe Seite in dieser Sprache. Neue Navigationen (Links) bleiben, wie
 * sie sind. In sich geschlossen (wird per toString eingebettet); `page`:
 * Sprache dieser Seite, `prefixes`: alle Sprachen außer Deutsch.
 */
export function localeHistoryBoot(
  page: string,
  prefixes: string[],
  legalPaths: string[]
) {
  const follow = () => {
    try {
      const chosen = localStorage.getItem("speisly-locale");
      if (
        !chosen ||
        chosen === page ||
        !(chosen === "de" || prefixes.includes(chosen))
      ) {
        return;
      }
      const path =
        page === "de"
          ? location.pathname
          : location.pathname.slice(page.length + 1) || "/";
      // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
      const legal = legalPaths.includes(path.replace(/\/+$/, "") || "/");
      // Rechtstexte gibt es nur auf Deutsch und Englisch
      const target = legal && chosen !== "de" ? "en" : chosen;
      if (target === page) {
        return;
      }
      const prefixed =
        target === "de" ? path : `/${target}${path === "/" ? "" : path}`;
      location.replace(prefixed + location.search + location.hash);
    } catch {
      // kein Speicher: Seite bleibt
    }
  };
  const [navigation] = performance.getEntriesByType("navigation") as
    | PerformanceNavigationTiming[]
    | [];
  if (navigation?.type === "back_forward") {
    follow();
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      follow();
    }
  });
}
