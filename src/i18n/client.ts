/**
 * Mehrsprachigkeit im Browser: Sprache der Seite und die Texte aus
 * `CLIENT_NAMESPACES`, eingebettet von components/layout/i18n-data.astro.
 *
 *   const { t, href, locale } = clientI18n();
 */
import type { ClientMessages } from "./client-namespaces";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./locales";
import { localizePath } from "./path";

export const I18N_DATA_ID = "speisly-i18n";

export type ClientI18n = {
  locale: Locale;
  t: ClientMessages;
  href: (path: string) => string;
};

let cached: ClientI18n | undefined;

export function clientI18n(): ClientI18n {
  if (!cached) {
    const data = JSON.parse(
      document.getElementById(I18N_DATA_ID)?.textContent ?? "{}"
    ) as { locale?: unknown; t?: ClientMessages };
    const locale = isLocale(data.locale) ? data.locale : DEFAULT_LOCALE;
    cached = {
      locale,
      t: data.t as ClientMessages,
      href: (path) => localizePath(path, locale),
    };
  }
  return cached;
}

// biome-ignore lint/performance/noBarrelFile: ein Import für Scripts im Browser (docs/i18n.md)
export { count, fmt, formatDecimal, formatEuro, formatNumber } from "./format";
