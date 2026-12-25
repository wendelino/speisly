import { Clock, Coffee, ExternalLink, Flame, MapPin } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { buttonVariants } from "@/components/ui/variants";
import { clientI18n, fmt } from "@/i18n/client";
import { LOCALE_INFO } from "@/i18n/locales";
import { isHoliday } from "@/lib/dates";
import {
  berlinClock,
  groupHours,
  type MensaState,
  rangeOn,
  stateAt,
  weekdayOf,
} from "@/lib/mensa-hours";
import {
  addressLine,
  getMensaInfo,
  googleMapsUrl,
  type OpeningHours,
  type Weekday,
} from "@/lib/mensa-info";
import { cn } from "@/lib/utils";
import { $mensaInfo, $mensaInfoOpen } from "@/stores/ui";
import { useAtom } from "@/stores/use-atom";

/**
 * Info-Drawer einer Mensa: Status jetzt, Öffnungszeiten der Woche, warme
 * Gerichte, Cafébar, Adresse und Link zu Google Maps. Daten aus
 * lib/mensa-info.ts (von Hand gepflegt), Status aus lib/mensa-hours.ts.
 */

const TRAILING_DOT = /\.$/;
/** ein Montag: Grundlage für die Namen der Wochentage */
const MONDAY = Date.UTC(2024, 0, 1);

/** „Mo“, „Di“ … in der Sprache der Seite */
function weekdayName(weekday: Weekday, intl: string): string {
  return new Intl.DateTimeFormat(intl, { weekday: "short", timeZone: "UTC" })
    .format(new Date(MONDAY + (weekday - 1) * 86_400_000))
    .replace(TRAILING_DOT, "");
}

/** Minute für Minute neu: Uhrzeit in Berlin, solange der Drawer offen ist */
function useBerlinClock(active: boolean) {
  const [clock, setClock] = useState(() => berlinClock());
  useEffect(() => {
    if (!active) {
      return;
    }
    setClock(berlinClock());
    const timer = setInterval(() => setClock(berlinClock()), 30_000);
    return () => clearInterval(timer);
  }, [active]);
  return clock;
}

const STATE_STYLE: Record<MensaState, string> = {
  open: "bg-mint-soft text-mint",
  soon: "bg-sun-soft text-sun",
  before: "bg-muted text-muted-foreground",
  after: "bg-muted text-muted-foreground",
  closed: "bg-muted text-muted-foreground",
};

function Section({
  icon,
  title,
  aside,
  children,
}: {
  icon: ReactNode;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2.5">
      <h3 className="flex items-center gap-2 font-display font-semibold text-base">
        <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-primary [&_svg]:size-4">
          {icon}
        </span>
        {title}
        {aside ? (
          <span className="font-normal font-sans text-muted-foreground text-xs">
            {aside}
          </span>
        ) : null}
      </h3>
      {children}
    </section>
  );
}

/** Wochenübersicht, Tage mit gleichen Zeiten zusammengefasst; heute markiert */
function HoursTable({
  hours,
  today,
}: {
  hours: OpeningHours[];
  /** heute, an Feiertagen undefined (die Zeiten gelten dann nicht) */
  today: Weekday | undefined;
}) {
  const { t, locale } = clientI18n();
  const { intl } = LOCALE_INFO[locale];
  const s = t.mensa.status;
  return (
    <dl className="divide-y divide-border/60 rounded-2xl bg-muted/50 px-4 text-sm">
      {groupHours(hours).map((group) => {
        const isToday =
          today !== undefined && today >= group.first && today <= group.last;
        const days =
          group.first === group.last
            ? weekdayName(group.first, intl)
            : fmt(s.range, {
                from: weekdayName(group.first, intl),
                to: weekdayName(group.last, intl),
              });
        return (
          <div
            className={cn(
              "flex items-center justify-between gap-4 py-2.5",
              isToday ? "font-semibold text-foreground" : null
            )}
            key={group.first}
          >
            <dt className="flex items-center gap-2">
              {days}
              {isToday ? (
                <span className="rounded-full bg-primary px-2 py-0.5 font-semibold text-[0.7rem] text-primary-foreground">
                  {t.mensa.drawer.today}
                </span>
              ) : null}
            </dt>
            <dd
              className={cn(
                "tabular-nums",
                group.range ? null : "text-muted-foreground"
              )}
            >
              {group.range ? fmt(s.range, group.range) : t.mensa.drawer.closed}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function MensaInfoDrawer({
  getReturnFocus,
}: {
  getReturnFocus: () => HTMLElement | undefined;
}) {
  const open = useAtom($mensaInfoOpen);
  const selected = useAtom($mensaInfo);
  const { t } = clientI18n();
  const clock = useBerlinClock(open);
  const info = selected ? getMensaInfo(selected.slug) : undefined;

  if (!(selected && info)) {
    return null;
  }

  const s = t.mensa.status;
  const d = t.mensa.drawer;
  const weekday = isHoliday(clock.day) ? undefined : weekdayOf(clock.day);
  const range = weekday && rangeOn(info.hours, weekday);
  const state = stateAt(range, clock.minutes);
  const statusText: Record<MensaState, string> = {
    open: range ? `${s.open} · ${fmt(s.until, { time: range.to })}` : s.open,
    soon: range ? fmt(s.soon, { time: range.to }) : s.after,
    before: range ? fmt(s.before, { time: range.from }) : s.closed,
    after: s.after,
    closed: s.closed,
  };
  const hotFood = info.hotFood;
  const location = info.cafebar?.location;
  const cafebarLocation = location ? d.cafebarLocation[location] : undefined;

  return (
    <Drawer onOpenChange={(next) => $mensaInfoOpen.set(next)} open={open}>
      <DrawerContent returnFocus={getReturnFocus()}>
        <DrawerHeader>
          <DrawerTitle>{selected.name}</DrawerTitle>
          <DrawerDescription className="sr-only">
            {d.description}
          </DrawerDescription>
          <span
            className={cn(
              "mt-1 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 font-semibold text-sm tabular-nums",
              STATE_STYLE[state]
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2 rounded-full bg-current",
                state === "open" ? "animate-pulse" : null
              )}
            />
            {statusText[state]}
          </span>
        </DrawerHeader>

        <DrawerBody className="space-y-6">
          <Section icon={<Clock />} title={d.hours}>
            <HoursTable hours={info.hours} today={weekday} />
          </Section>

          {hotFood ? (
            <Section icon={<Flame />} title={d.hotFood}>
              <p className="text-sm tabular-nums">
                {hotFood.to
                  ? fmt(s.range, { from: hotFood.from, to: hotFood.to })
                  : fmt(d.hotFoodFrom, { time: hotFood.from })}
              </p>
            </Section>
          ) : null}

          {info.cafebar ? (
            <Section
              aside={cafebarLocation}
              icon={<Coffee />}
              title={d.cafebar}
            >
              <HoursTable hours={info.cafebar.hours} today={weekday} />
            </Section>
          ) : null}

          <Section icon={<MapPin />} title={d.address}>
            <address className="text-sm not-italic leading-relaxed">
              {/* deutsche Adresse, auch auf Arabisch von links nach rechts */}
              <bdi dir="ltr">{info.address.street}</bdi>
              <br />
              <bdi dir="ltr">
                {info.address.zip} {info.address.city}
              </bdi>
            </address>
          </Section>

          <p className="text-muted-foreground text-xs leading-relaxed">
            {d.note}{" "}
            <a
              className="inline-flex items-center gap-1 font-semibold text-primary underline-offset-2 hover:underline"
              href={info.url}
              rel="noopener"
              target="_blank"
            >
              {d.website}
              <ExternalLink aria-hidden="true" className="size-3" />
            </a>
          </p>
        </DrawerBody>

        <DrawerFooter>
          <a
            className={buttonVariants({ size: "lg" })}
            href={googleMapsUrl(selected.name, info)}
            rel="noopener"
            target="_blank"
            title={addressLine(info)}
          >
            <MapPin aria-hidden="true" />
            {d.maps}
          </a>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
