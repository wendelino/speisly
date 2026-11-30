import { LOCALE_INFO, type Locale } from "./locales";

/**
 * Platzhalter und Mehrzahl für Texte aus den Wörterbüchern, auf Server und
 * im Browser gleich (die Wörterbücher sind reine Daten, keine Funktionen).
 *
 * - Platzhalter: `"Speiseplan für {day}"` mit `fmt(text, { day })`
 * - Mehrzahl: `plural({ one: "{count} Gericht", other: "{count} Gerichte" })`
 *   im Wörterbuch, `count(text, n, locale)` wählt die Form über
 *   `Intl.PluralRules` (Arabisch kennt zero/one/two/few/many/other)
 */
export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";
type PluralForms = { other: string } & Partial<Record<PluralCategory, string>>;
declare const pluralBrand: unique symbol;
/** Mehrzahl-Text; nur über `plural()` (die Marke gibt es nur im Typ) */
export type Plural = PluralForms & { readonly [pluralBrand]: true };

/** Markiert einen Eintrag im Wörterbuch als Mehrzahl-Text */
export const plural = (forms: PluralForms): Plural => forms as Plural;

type Params = Record<string, string | number>;

export function fmt(template: string, params: Params = {}): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole
  );
}

const pluralRules = new Map<Locale, Intl.PluralRules>();

/** Mehrzahl-Text für `n`; `{count}` wird zur formatierten Zahl */
export function count(
  forms: Plural,
  n: number,
  locale: Locale,
  params: Params = {}
): string {
  let rules = pluralRules.get(locale);
  if (!rules) {
    rules = new Intl.PluralRules(LOCALE_INFO[locale].intl);
    pluralRules.set(locale, rules);
  }
  const category = rules.select(n) as PluralCategory;
  // Arabisch: „zero“ meldet PluralRules nicht, die exakte 0 ist trotzdem nett
  const template =
    (n === 0 ? forms.zero : undefined) ?? forms[category] ?? forms.other;
  return fmt(template, { count: formatNumber(n, locale), ...params });
}

export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(LOCALE_INFO[locale].intl, options).format(value);
}

/** Zahl mit fester Anzahl Nachkommastellen, z. B. 4.25 → „4,3“ (de) */
export function formatDecimal(
  value: number,
  locale: Locale,
  digits = 1
): string {
  return formatNumber(value, locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/** Cent-Betrag als Preis ohne Währung, z. B. 526 → „5,26“ (de), „5.26“ (en) */
export function formatEuro(cents: number, locale: Locale): string {
  return formatDecimal(cents / 100, locale, 2);
}
