// @ts-check
/**
 * Sprachcodes (URL-Präfix) als reines JS, damit astro.config.mjs sie ohne
 * TypeScript lesen kann (integration.mjs). Details: locales.ts.
 */
export const LOCALE_CODES = /** @type {const} */ ([
  "de",
  "en",
  "es",
  "fr",
  "it",
  "tr",
  "uk",
  "ar",
  "zh",
]);

/** Seiten nur auf Deutsch und Englisch (locales.ts, `LEGAL_LOCALES`) */
export const LEGAL_PATHS = ["/datenschutz", "/impressum"];
