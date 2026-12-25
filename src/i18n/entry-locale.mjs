// @ts-check
/**
 * Einstieg von außen (geteilter Link, Lesezeichen, App-Start) auf eine Seite
 * in der falschen Sprache: wohin umleiten? Eine Regel für Server
 * (server/locale-redirect.mjs, vor dem Route Cache) und Browser
 * (i18n/preference.ts, `localeBoot`, für Seiten aus dem Service Worker).
 *
 * 1. Gewählte Sprache (Cookie `speisly-locale`) gewinnt immer.
 * 2. Ohne Wahl, nur auf Seiten mit Präfix: Versteht der Browser die Sprache
 *    der Seite nicht (`Accept-Language`), geht es in seine erste
 *    unterstützte Sprache. Deutsch ist die Grundsprache, dort bleibt es beim
 *    Hinweis „gibt es auch auf …“ (language-suggestion.astro).
 * 3. Rechtstexte gibt es nur auf Deutsch und Englisch.
 *
 * In sich geschlossen: Der Browser bekommt die Funktion per `toString`.
 *
 * @param {{ pathname: string, chosen: string | null, languages: readonly string[] }} visit
 *   Pfad der Seite (mit Präfix, ohne Query), gewählte Sprache,
 *   Browsersprachen (wichtigste zuerst)
 * @param {{ locales: readonly string[], legalPaths: readonly string[] }} site
 *   alle Sprachen (Deutsch ohne Präfix zuerst), Seiten nur auf Deutsch und
 *   Englisch
 * @returns {string | null} neuer Pfad, `null` = Seite passt
 */
export function entryRedirect(visit, site) {
  const { pathname, chosen, languages } = visit;
  const { locales, legalPaths } = site;
  const base = locales[0];
  const first = pathname.split("/")[1] ?? "";
  const prefixed = first !== base && locales.includes(first);
  const page = prefixed ? first : base;
  const path = prefixed ? pathname.slice(first.length + 1) || "/" : pathname;
  // `/en//fremde.seite/`: ohne Präfix wäre das Ziel ein anderer Host
  if (path.startsWith("//") || path.startsWith("/\\")) {
    return null;
  }

  let wanted = chosen && locales.includes(chosen) ? chosen : null;
  if (!wanted && page !== base) {
    const codes = languages.map((tag) => tag.toLowerCase().split("-")[0]);
    if (codes.length > 0 && !codes.includes(page)) {
      wanted = codes.find((code) => locales.includes(code)) ?? null;
    }
  }
  if (!wanted) {
    return null;
  }
  // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
  const legal = legalPaths.includes(path.replace(/\/+$/, "") || "/");
  const target = legal && wanted !== base ? "en" : wanted;
  if (target === page) {
    return null;
  }
  return target === base ? path : `/${target}${path === "/" ? "" : path}`;
}
