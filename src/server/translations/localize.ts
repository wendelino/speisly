import type { Locale } from "@/i18n/locales";
import { loadAllTranslations, loadTranslations } from "./store";
import { dishSource, extraSource, hashOf } from "./text";

/**
 * Gerichtstexte in der Sprache der Seite: nach der eigentlichen Abfrage
 * gesammelt nachschlagen (der Hash entsteht im Code, ein Join in SQL geht
 * nicht). Eine kleine zweite Abfrage, gecacht mit der Seite im Route Cache.
 * Fehlt eine Übersetzung, bleibt der deutsche Text und bekommt `lang: "de"`.
 */

export type Localized = {
  /** deutscher Originaltext, wenn Name und Untertitel übersetzt sind */
  original?: { name: string; subtitle: string };
  /** "de": deutscher Text auf einer anderen Sprachseite (keine Übersetzung) */
  lang?: "de";
};

export const dishHash = (item: { name: string; subtitle: string }) =>
  hashOf(dishSource(item.name, item.subtitle));

/** Name und Untertitel übersetzen; auf Deutsch unverändert */
export async function localizeTexts<
  T extends { name: string; subtitle: string },
>(items: T[], locale: Locale): Promise<(T & Localized)[]> {
  if (locale === "de" || items.length === 0) {
    return items;
  }
  const translations = await loadTranslations(items.map(dishHash), locale);
  return items.map((item) => {
    const translated = translations.get(dishHash(item));
    return translated
      ? {
          ...item,
          name: translated.name,
          subtitle: translated.subtitle,
          original: { name: item.name, subtitle: item.subtitle },
        }
      : { ...item, lang: "de" as const };
  });
}

export async function localizeText<
  T extends { name: string; subtitle: string },
>(item: T, locale: Locale): Promise<T & Localized> {
  const [localized] = await localizeTexts([item], locale);
  return localized;
}

/** Beilagen übersetzen (`kind = "extra"`) */
export async function localizeExtras(
  extras: string[],
  locale: Locale
): Promise<{ text: string; lang?: "de" }[]> {
  if (locale === "de" || extras.length === 0) {
    return extras.map((text) => ({ text }));
  }
  const hash = (extra: string) => hashOf(extraSource(extra));
  const translations = await loadTranslations(extras.map(hash), locale);
  return extras.map((extra) => {
    const translated = translations.get(hash(extra));
    return translated
      ? { text: translated.name }
      : { text: extra, lang: "de" as const };
  });
}

/**
 * Namen in allen Sprachen auf einmal (Push: jedes Abo hat seine Sprache).
 * Hash → Sprache → übersetzter Name.
 */
export async function translatedNames(
  items: { name: string; subtitle: string }[]
): Promise<Map<string, Map<string, string>>> {
  const all = await loadAllTranslations(items.map(dishHash));
  return new Map(
    [...all].map(([hash, byLocale]) => [
      hash,
      new Map([...byLocale].map(([locale, text]) => [locale, text.name])),
    ])
  );
}
