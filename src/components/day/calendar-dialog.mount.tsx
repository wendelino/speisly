import type { DayPickerLocale } from "react-day-picker/locale";
import { mountOnce } from "@/components/on-demand";
import { $calendarOpen } from "@/stores/ui";
import { CalendarDialog } from "./calendar-dialog";

/**
 * Rendert den Kalender geschlossen vorab, damit das erste Öffnen sofort geht.
 * `locale`: Sprache der Seite (day-picker-locale.ts)
 */
export function mountCalendar(selected: string, locale: DayPickerLocale): void {
  mountOnce("calendar", () => (
    <CalendarDialog locale={locale} selected={selected} />
  ));
}

export function openCalendar(selected: string, locale: DayPickerLocale): void {
  mountCalendar(selected, locale);
  $calendarOpen.set(true);
}
