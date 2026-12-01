import { format } from "date-fns";
import type { DayPickerLocale } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { clientI18n } from "@/i18n/client";
import { addDays, DAY_WINDOW, todayBerlin } from "@/lib/dates";
import { isoDayToLocalDate } from "@/lib/format";
import { $calendarOpen } from "@/stores/ui";
import { useAtom } from "@/stores/use-atom";

type Props = {
  /** ausgewählter Tag (`YYYY-MM-DD`) */
  selected: string;
  /** Sprache der Seite (day-picker-locale.ts) */
  locale: DayPickerLocale;
};

/**
 * Kalender der Tagesauswahl als Drawer (Handy: Bottom-Sheet zum Wegziehen).
 * Kein am Button verankertes Popover: nichts springt beim Öffnen. Wird erst
 * beim ersten Öffnen geladen. Tage außerhalb von DAY_WINDOW sind 404 und
 * daher nicht wählbar. Bei `dir="rtl"` spiegelt react-day-picker Pfeile
 * und Tastatur.
 */
export function CalendarDialog({ selected, locale }: Props) {
  const { t, href } = clientI18n();
  const open = useAtom($calendarOpen);
  const selectedDate = isoDayToLocalDate(selected);
  // Fenster wie parseDayParam (lib/dates.ts) ab „heute“ in Berlin, nicht in
  // der Zeitzone des Geräts
  const today = todayBerlin();
  const first = isoDayToLocalDate(addDays(today, -DAY_WINDOW.past));
  const last = isoDayToLocalDate(addDays(today, DAY_WINDOW.future));

  return (
    <Drawer onOpenChange={(value) => $calendarOpen.set(value)} open={open}>
      <DrawerContent
        className="sm:max-w-sm"
        returnFocus="[data-calendar-trigger]"
      >
        <DrawerHeader>
          <DrawerTitle>{t.calendar.title}</DrawerTitle>
          <DrawerDescription>{t.calendar.description}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <Calendar
            className="mx-auto [--cell-size:--spacing(10)]"
            defaultMonth={selectedDate}
            dir={document.documentElement.dir === "rtl" ? "rtl" : "ltr"}
            disabled={[
              { dayOfWeek: [0, 6] },
              { before: first },
              { after: last },
            ]}
            endMonth={last}
            locale={locale}
            mode="single"
            onSelect={(date) => {
              if (!date) {
                return;
              }
              $calendarOpen.set(false);
              window.location.assign(
                href(`/day/${format(date, "yyyy-MM-dd")}`)
              );
            }}
            selected={selectedDate}
            startMonth={first}
          />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
