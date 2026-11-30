/**
 * Sprachen der App. Deutsch ohne Präfix (`/day/…`), alle anderen mit
 * (`/en/day/…`). Neue Sprache: hier eintragen, Wörterbuch unter
 * `messages/<code>/` anlegen (Typprüfung meldet fehlende Texte) und in
 * `messages/index.ts` aufnehmen. Die Routen entstehen automatisch
 * (`integration.mjs`).
 *
 * Datenschutzerklärung und Impressum gibt es nur auf Deutsch und Englisch
 * (`LEGAL_LOCALES`), die anderen Sprachen zeigen die englische Fassung.
 */
import { LOCALE_CODES } from "./locale-codes.mjs";

export type Locale = (typeof LOCALE_CODES)[number];

export const LOCALES: readonly Locale[] = LOCALE_CODES;
export const DEFAULT_LOCALE: Locale = "de";

type LocaleInfo = {
  /** Name in der Sprache selbst (Sprachwahl) */
  name: string;
  /** `lang`-Attribut und `hreflang` */
  tag: string;
  /** Locale für `Intl` (Datum, Zahlen); Arabisch mit lateinischen Ziffern */
  intl: string;
  dir: "ltr" | "rtl";
};

export const LOCALE_INFO: Record<Locale, LocaleInfo> = {
  de: { name: "Deutsch", tag: "de", intl: "de-DE", dir: "ltr" },
  en: { name: "English", tag: "en", intl: "en-GB", dir: "ltr" },
  es: { name: "Español", tag: "es", intl: "es-ES", dir: "ltr" },
  fr: { name: "Français", tag: "fr", intl: "fr-FR", dir: "ltr" },
  it: { name: "Italiano", tag: "it", intl: "it-IT", dir: "ltr" },
  tr: { name: "Türkçe", tag: "tr", intl: "tr-TR", dir: "ltr" },
  uk: { name: "Українська", tag: "uk", intl: "uk-UA", dir: "ltr" },
  ar: { name: "العربية", tag: "ar", intl: "ar-u-nu-latn", dir: "rtl" },
  zh: { name: "简体中文", tag: "zh-Hans", intl: "zh-CN", dir: "ltr" },
};

/** Sprachen mit eigener Datenschutzerklärung und eigenem Impressum */
export const LEGAL_LOCALES: readonly Locale[] = ["de", "en"];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as string[]).includes(value);
}

/** Sprache der Rechtstexte: Deutsch oder sonst Englisch */
export function legalLocale(locale: Locale): Locale {
  return LEGAL_LOCALES.includes(locale) ? locale : "en";
}
