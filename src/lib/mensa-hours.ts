/**
 * Öffnungsstatus der Mensen („Jetzt geöffnet“, „Schließt bald“ …) aus den
 * von Hand gepflegten Zeiten in lib/mensa-info.ts, immer in Berliner Zeit.
 *
 * Die Speiseplan-Seiten liegen bis Mitternacht im Route Cache, der Status
 * entsteht daher im Browser: `mensaStatusBoot` läuft als Inline-Script direkt
 * hinter jedem Badge (vor dem ersten Paint, mensa-status.astro) und danach
 * jede Minute erneut (meal-list.astro). Es setzt nur `data-state` an den
 * Badges; die Texte rendert der Server für jeden Zustand vor.
 */
import { TIME_ZONE, toUtcDate } from "./dates";
import type { OpeningHours, Time, Weekday } from "./mensa-info";

/**
 * - `before`: öffnet heute noch
 * - `open`: geöffnet
 * - `soon`: schließt in höchstens 45 Minuten
 * - `after`: hatte heute schon geöffnet
 * - `closed`: heute gar nicht geöffnet
 */
export type MensaState = "before" | "open" | "soon" | "after" | "closed";

/** Zeitspanne eines Tages */
export type DayRange = { from: Time; to: Time };

/** Wochentag nach ISO (1 = Montag) zu `YYYY-MM-DD` */
export function weekdayOf(isoDay: string): Weekday {
  return (((toUtcDate(isoDay).getUTCDay() + 6) % 7) + 1) as Weekday;
}

/** Öffnungszeit an diesem Wochentag, falls geöffnet */
export function rangeOn(
  hours: OpeningHours[],
  weekday: Weekday
): DayRange | undefined {
  const entry = hours.find((h) => h.days.includes(weekday));
  return entry ? { from: entry.from, to: entry.to } : undefined;
}

/**
 * Zustand zur Minute des Tages (0 … 1439). In sich geschlossen, weil
 * `mensaStatusBoot` sie per `toString()` eingebettet bekommt.
 */
export function stateAt(
  range: DayRange | undefined | null,
  minutes: number
): MensaState {
  if (!range) {
    return "closed";
  }
  const toMinutes = (time: string) => {
    const [h, m] = time.split(":").map(Number);
    return h * 60 + m;
  };
  const from = toMinutes(range.from);
  const to = toMinutes(range.to);
  if (minutes < from) {
    return "before";
  }
  if (minutes >= to) {
    return "after";
  }
  // „Schließt bald“ ab 45 Minuten vor Schluss
  return to - minutes <= 45 ? "soon" : "open";
}

/** Heute in Berlin und die Minute des Tages */
export function berlinClock(now: Date = new Date()): {
  day: string;
  minutes: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return {
    day: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/**
 * Setzt `data-state` an jedem `[data-mensa-status]` (Attribute: `data-day`
 * als `YYYY-MM-DD`, `data-from`/`data-to` als `HH:MM`, ohne beides heute
 * geschlossen). Badges eines anderen Tags als heute bleiben ohne Zustand und
 * zeigen nur die Zeiten. In sich geschlossen (per `toString()` eingebettet);
 * `state` ist `stateAt`.
 */
export function mensaStatusBoot(state: typeof stateAt) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  const today = `${get("year")}-${get("month")}-${get("day")}`;
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));

  for (const badge of document.querySelectorAll<HTMLElement>(
    "[data-mensa-status]"
  )) {
    const { day, from, to } = badge.dataset;
    if (day !== today) {
      delete badge.dataset.state;
      continue;
    }
    badge.dataset.state = state(
      from && to ? { from: from as Time, to: to as Time } : null,
      minutes
    );
  }
}

/** Wochentage mit denselben Zeiten, z. B. Mo–Do 10:00–14:00 */
export type HoursGroup = {
  first: Weekday;
  last: Weekday;
  range: DayRange | undefined;
};

/**
 * Fasst aufeinanderfolgende Wochentage mit gleichen Zeiten zusammen (Montag
 * bis Sonntag, geschlossene Tage mit `range: undefined`)
 */
export function groupHours(hours: OpeningHours[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (let day = 1; day <= 7; day++) {
    const weekday = day as Weekday;
    const range = rangeOn(hours, weekday);
    const last = groups.at(-1);
    if (
      last &&
      last.range?.from === range?.from &&
      last.range?.to === range?.to
    ) {
      last.last = weekday;
    } else {
      groups.push({ first: weekday, last: weekday, range });
    }
  }
  return groups;
}
