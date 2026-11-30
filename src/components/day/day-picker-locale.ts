import type { DayPickerLocale } from "react-day-picker/locale";
import type { Locale } from "@/i18n/locales";

/**
 * Sprache des Kalenders (react-day-picker: date-fns-Locale mit übersetzten
 * Beschriftungen). Je Sprache ein eigener Chunk, geladen nur die der Seite.
 */
const LOADERS: Record<Locale, () => Promise<DayPickerLocale>> = {
  de: () => import("react-day-picker/locale/de").then((m) => m.de),
  en: () => import("react-day-picker/locale/en-GB").then((m) => m.enGB),
  es: () => import("react-day-picker/locale/es").then((m) => m.es),
  fr: () => import("react-day-picker/locale/fr").then((m) => m.fr),
  it: () => import("react-day-picker/locale/it").then((m) => m.it),
  tr: () => import("react-day-picker/locale/tr").then((m) => m.tr),
  uk: () => import("react-day-picker/locale/uk").then((m) => m.uk),
  ar: () => import("react-day-picker/locale/ar").then((m) => m.ar),
  zh: () => import("react-day-picker/locale/zh-CN").then((m) => m.zhCN),
};

export function loadDayPickerLocale(locale: Locale): Promise<DayPickerLocale> {
  return LOADERS[locale]();
}
