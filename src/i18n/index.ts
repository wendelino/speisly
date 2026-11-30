/**
 * Mehrsprachigkeit (Server). Die Middleware legt `Astro.locals.i18n` für jede
 * Anfrage an (Sprache aus dem URL-Präfix, src/middleware.ts):
 *
 *   const { t, href, locale } = Astro.locals.i18n;
 *   <a href={href("/feedback")}>{t.common.header.feedback}</a>
 *
 * Texte mit Platzhaltern über `fmt`, Mehrzahl über `count` (format.ts).
 * Im Browser: `clientI18n()` aus client.ts.
 */
import { CLIENT_NAMESPACES, type ClientMessages } from "./client-namespaces";
import { DEFAULT_LOCALE, LOCALE_INFO, type Locale } from "./locales";
import { MESSAGES } from "./messages";
import { localizePath } from "./path";
import type { Messages } from "./types";

export type I18n = {
  locale: Locale;
  t: Messages;
  /** interner Link in dieser Sprache (path.ts, `localizePath`) */
  href: (path: string) => string;
  /** `lang`-Attribut */
  tag: string;
  dir: "ltr" | "rtl";
};

const cache = new Map<Locale, I18n>();

export function i18nFor(locale: Locale = DEFAULT_LOCALE): I18n {
  let i18n = cache.get(locale);
  if (!i18n) {
    i18n = {
      locale,
      t: MESSAGES[locale],
      href: (path) => localizePath(path, locale),
      tag: LOCALE_INFO[locale].tag,
      dir: LOCALE_INFO[locale].dir,
    };
    cache.set(locale, i18n);
  }
  return i18n;
}

/** Auszug für den Browser (client-namespaces.ts) */
export function clientMessages(locale: Locale): ClientMessages {
  const t = MESSAGES[locale];
  return Object.fromEntries(
    CLIENT_NAMESPACES.map((ns) => [ns, t[ns]])
  ) as ClientMessages;
}

// biome-ignore lint/performance/noBarrelFile: ein Import für Seiten und Komponenten (docs/i18n.md)
export { count, fmt, formatDecimal, formatEuro, formatNumber } from "./format";
export type { Locale } from "./locales";
export { DEFAULT_LOCALE, LOCALE_INFO, LOCALES } from "./locales";
export { localizePath, splitLocale } from "./path";
