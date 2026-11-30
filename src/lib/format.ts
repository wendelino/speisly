/**
 * Formatierung für die Anzeige in der Sprache der Seite: Tage (ISO-Strings
 * `YYYY-MM-DD`, siehe lib/dates.ts) über `Intl.DateTimeFormat`, Zahlen und
 * Preise über `Intl.NumberFormat` (i18n/format.ts).
 */
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { formatDecimal, formatEuro } from "@/i18n/format";
import { LOCALE_INFO, type Locale } from "@/i18n/locales";
import { diffDays, toUtcDate } from "./dates";

// biome-ignore lint/performance/noBarrelFile: Zahlenformate neben den Datumsformaten
export { formatDecimal, formatEuro } from "@/i18n/format";

/** Benannte Datumsformate (Beispiele auf Deutsch) */
export const DAY_FORMATS = {
  /** „Mittwoch, 7. Oktober 2026“ */
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  /** „Mittwoch, 7. Oktober“ */
  weekdayDayMonth: { weekday: "long", day: "numeric", month: "long" },
  /** „Mi., 7. Okt. 2026“ */
  medium: { weekday: "short", day: "numeric", month: "short", year: "numeric" },
  /** „7. Oktober“ */
  dayMonth: { day: "numeric", month: "long" },
  /** „Mittwoch“ */
  weekday: { weekday: "long" },
  /** „Mi“ (Tagesauswahl) */
  weekdayShort: { weekday: "short" },
  /** „07“ */
  dayOfMonth: { day: "2-digit" },
  /** „07.10.26“ */
  numeric: { day: "2-digit", month: "2-digit", year: "2-digit" },
  /** „7.10.26“ */
  numericShort: { day: "numeric", month: "numeric", year: "2-digit" },
  /** „07.10.2026“ */
  numericLong: { day: "2-digit", month: "2-digit", year: "numeric" },
  /** „7. Oktober 2026“ */
  dayMonthYear: { day: "numeric", month: "long", year: "numeric" },
  /** „7. Okt. 2026“ (Meine Daten) */
  dayMonthShortYear: { day: "numeric", month: "short", year: "numeric" },
  /** „Mi., 7. Okt.“ (Favoriten) */
  weekdayDayMonthShort: { weekday: "short", day: "numeric", month: "short" },
  /** „Mittwoch, 07.10.26“ */
  weekdayNumeric: {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DayFormat = keyof typeof DAY_FORMATS;

const formatters = new Map<string, Intl.DateTimeFormat>();
const DIGIT = /\d/;
const TRAILING_DOT = /\.$/;
const SHORT_WEEKDAY = /^(\p{L}{2}\.) (?=\d)/u;

/** `YYYY-MM-DD` in einem benannten Format, unabhängig von der Zeitzone */
export function formatDay(
  isoDay: string,
  style: DayFormat,
  locale: Locale
): string {
  const key = `${locale}:${style}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE_INFO[locale].intl, {
      ...DAY_FORMATS[style],
      timeZone: "UTC",
    });
    formatters.set(key, formatter);
  }
  // Deutsch kürzt Wochentage mit Punkt ab („Mi.“), in der Tagesauswahl ohne
  if (style === "dayOfMonth") {
    // nur die Zahl: Chinesisch und Japanisch hängen sonst „日“ an
    return (
      formatter
        .formatToParts(toUtcDate(isoDay))
        .find((part) => part.type === "day")?.value ?? isoDay.slice(8)
    );
  }
  const text = formatter.format(toUtcDate(isoDay));
  if (style === "weekdayShort") {
    return text.replace(TRAILING_DOT, "");
  }
  // Bun (ICU) lässt das Komma nach dem abgekürzten Wochentag weg, Node
  // nicht: „Mi. 7. Okt.“ → „Mi., 7. Okt.“
  return locale === "de" && style === "medium"
    ? text.replace(SHORT_WEEKDAY, "$1, ")
    : text;
}

/** `YYYY-MM-DD` → „Mittwoch, 7. Oktober 2026“ */
export function formatLongDay(isoDay: string, locale: Locale): string {
  return formatDay(isoDay, "long", locale);
}

const capitalize = (text: string, locale: Locale) =>
  text.charAt(0).toLocaleUpperCase(LOCALE_INFO[locale].intl) + text.slice(1);

/**
 * Tag relativ zu „heute“ (Berlin): Heute, Morgen, Gestern …
 * (`Intl.RelativeTimeFormat`), in der letzten Woche der Wochentag, sonst
 * Wochentag und Datum.
 */
export function formatRelativeDay(
  isoDay: string,
  today: string,
  locale: Locale
): string {
  const diff = diffDays(today, isoDay);
  if (Math.abs(diff) <= 2) {
    const relative = new Intl.RelativeTimeFormat(LOCALE_INFO[locale].intl, {
      numeric: "auto",
    }).format(diff, "day");
    // Sprachen ohne eigenes Wort für ±2 Tage („in 2 days“): Wochentag
    if (Math.abs(diff) <= 1 || !DIGIT.test(relative)) {
      return capitalize(relative, locale);
    }
    return capitalize(formatDay(isoDay, "weekday", locale), locale);
  }
  return capitalize(
    formatDay(
      isoDay,
      diff < -2 && diff > -7 ? "weekday" : "weekdayNumeric",
      locale
    ),
    locale
  );
}

/** `YYYY-MM-DD` als lokales Datum (für date-fns und den Kalender) */
export function isoDayToLocalDate(isoDay: string): Date {
  const [y, m, d] = isoDay.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Nur Admin und Server-Meldungen (Deutsch): date-fns-Muster, z. B. "d.M.yy" */
export function formatDayDe(isoDay: string, pattern: string): string {
  return format(isoDayToLocalDate(isoDay), pattern, { locale: de });
}

/** Nur Admin und Server-Meldungen (Deutsch) */
export const formatDecimalDe = (value: number, digits = 1) =>
  formatDecimal(value, "de", digits);
export const formatEuroDe = (cents: number) => formatEuro(cents, "de");
