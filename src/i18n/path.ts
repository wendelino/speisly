import { LEGAL_PATHS } from "./locale-codes.mjs";
import { DEFAULT_LOCALE, isLocale, type Locale, legalLocale } from "./locales";

/**
 * Sprache und Pfad ohne Präfix: `/en/day/2026-12-01` → `en`, `/day/2026-12-01`;
 * `/en` → `en`, `/`. Ohne bekanntes Präfix Deutsch.
 */
const PREFIX = /^\/([a-z]{2})(\/.*)?$/;
const QUERY_OR_HASH = /[?#]/;
const TRAILING_SLASHES = /\/+$/;

export function splitLocale(pathname: string): {
  locale: Locale;
  path: string;
} {
  const match = PREFIX.exec(pathname);
  if (match && isLocale(match[1]) && match[1] !== DEFAULT_LOCALE) {
    return { locale: match[1], path: match[2] || "/" };
  }
  return { locale: DEFAULT_LOCALE, path: pathname };
}

/** Pfad ohne Präfix gehört zu einer Seite nur auf Deutsch und Englisch */
export function isLegalPath(path: string): boolean {
  const bare =
    path.split(QUERY_OR_HASH)[0].replace(TRAILING_SLASHES, "") || "/";
  return LEGAL_PATHS.includes(bare);
}

/**
 * Interner Link in einer Sprache: `/meal/x` → `/en/meal/x`, `/` → `/en`.
 * Rechtstexte zeigen in Sprachen ohne eigene Fassung auf die englische.
 * Externe URLs, Anker und Pfade außerhalb der Seiten bleiben, wie sie sind.
 */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return path;
  }
  const target = isLegalPath(path) ? legalLocale(locale) : locale;
  if (target === DEFAULT_LOCALE) {
    return path;
  }
  if (path === "/" || path.startsWith("/?") || path.startsWith("/#")) {
    return `/${target}${path.slice(1)}`;
  }
  return `/${target}${path}`;
}
