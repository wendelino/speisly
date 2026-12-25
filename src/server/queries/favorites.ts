import { and, asc, desc, eq, gte, inArray, lt } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import { addDays, toIsoDay, toUtcDate } from "@/lib/dates";
import { meal, mensa, mensaMeal } from "@/lib/db/schema/schema";
import { mensaDisplayName } from "@/lib/mensa-info";
import { db } from "../db";
import { resolveAliases } from "../pipeline/dish/curate";
import { localizeTexts } from "../translations/localize";

/**
 * Favoriten sind Gerichtsschlüssel (src/server/pipeline/dish/key.ts), wie die
 * Bewertungen: Ein anderes Gericht unter derselben Quell-ID ist kein
 * Favorit, dieselbe Tagessuppe unter einer anderen ID schon.
 */
export type FavoriteMeal = {
  /** Gerichtsschlüssel */
  key: string;
  /**
   * Schlüssel, den der Browser geschickt hat; weicht er von `key` ab, wurde
   * er im Admin zusammengelegt und der Browser soll ihn ersetzen
   */
  requestedKey: string;
  name: string;
  subtitle: string;
  imgPath: string | null;
  /** Gericht und Ausgabe für den Link (nächster Termin, sonst der letzte) */
  mealId: string;
  mensaMealId: string;
  /** nächster Termin ab heute (Tag, Mensen) */
  next: { date: string; mensen: string[] } | null;
  /** letzter Termin vor heute */
  last: string | null;
  /** "de": Name nicht übersetzt (src/server/translations/localize.ts) */
  lang?: "de";
};

/** Wie weit „nächster Termin“ in die Zukunft schaut (Sync: heute bis +7) */
const LOOKAHEAD_DAYS = 14;

/**
 * Lieblingsgerichte mit nächstem und letztem Termin (für /favoriten). Die
 * Schlüssel kommen aus dem Browser; zusammengelegte werden umgeleitet
 * (`dish_key_alias`), Schlüssel ohne Ausgabe fallen weg. Reihenfolge wie
 * `requested`.
 */
export async function getFavoriteMeals(
  requested: string[],
  today: string,
  /** Sprache der Namen (src/server/translations), sonst deutsch */
  locale: Locale = "de"
): Promise<FavoriteMeal[]> {
  if (requested.length === 0) {
    return [];
  }
  const aliases = await resolveAliases(requested);
  const resolve = (key: string) => aliases.get(key) ?? key;
  const keys = [...new Set(requested.map(resolve))];
  const from = toUtcDate(today);
  const [latest, upcoming, past] = await Promise.all([
    // Text und Bild der neuesten Ausgabe je Schlüssel
    db
      .selectDistinctOn([mensaMeal.dishKey], {
        key: mensaMeal.dishKey,
        name: mensaMeal.name,
        subtitle: mensaMeal.subtitle,
        imgPath: meal.imgPath,
        mealId: mensaMeal.mealId,
        mensaMealId: mensaMeal.id,
      })
      .from(mensaMeal)
      .innerJoin(meal, eq(mensaMeal.mealId, meal.id))
      .where(inArray(mensaMeal.dishKey, keys))
      .orderBy(mensaMeal.dishKey, desc(mensaMeal.date), asc(mensaMeal.id)),
    db
      .select({
        key: mensaMeal.dishKey,
        mealId: mensaMeal.mealId,
        mensaMealId: mensaMeal.id,
        date: mensaMeal.date,
        mensaName: mensa.name,
        mensaSlug: mensa.slug,
      })
      .from(mensaMeal)
      .innerJoin(mensa, eq(mensaMeal.mensaId, mensa.id))
      .where(
        and(
          inArray(mensaMeal.dishKey, keys),
          gte(mensaMeal.date, from),
          lt(mensaMeal.date, toUtcDate(addDays(today, LOOKAHEAD_DAYS)))
        )
      )
      .orderBy(asc(mensaMeal.date), asc(mensa.name)),
    db
      .selectDistinctOn([mensaMeal.dishKey], {
        key: mensaMeal.dishKey,
        date: mensaMeal.date,
      })
      .from(mensaMeal)
      .where(and(inArray(mensaMeal.dishKey, keys), lt(mensaMeal.date, from)))
      .orderBy(mensaMeal.dishKey, desc(mensaMeal.date)),
  ]);

  const next = new Map<
    string,
    { date: string; mensen: string[]; mealId: string; mensaMealId: string }
  >();
  for (const { mensaSlug, ...upcomingRow } of upcoming) {
    const row = {
      ...upcomingRow,
      mensaName: mensaDisplayName(mensaSlug, upcomingRow.mensaName),
    };
    const date = toIsoDay(row.date);
    const entry = next.get(row.key);
    if (!entry) {
      next.set(row.key, {
        date,
        mensen: [row.mensaName],
        mealId: row.mealId,
        mensaMealId: row.mensaMealId,
      });
    } else if (entry.date === date && !entry.mensen.includes(row.mensaName)) {
      entry.mensen.push(row.mensaName);
    }
  }
  const last = new Map(past.map((row) => [row.key, toIsoDay(row.date)]));
  const byKey = new Map(
    (await localizeTexts(latest, locale)).map(
      // `original` braucht die Liste nicht
      ({ original: _original, ...row }) => [row.key, row]
    )
  );

  return requested.flatMap((requestedKey) => {
    const key = resolve(requestedKey);
    const row = byKey.get(key);
    if (!row) {
      return [];
    }
    const upcomingServing = next.get(key);
    return [
      {
        ...row,
        requestedKey,
        mealId: upcomingServing?.mealId ?? row.mealId,
        mensaMealId: upcomingServing?.mensaMealId ?? row.mensaMealId,
        next: upcomingServing
          ? { date: upcomingServing.date, mensen: upcomingServing.mensen }
          : null,
        last: last.get(key) ?? null,
      },
    ];
  });
}

/**
 * Favoriten von früher (Gericht-IDs) → Gerichtsschlüssel der neuesten
 * Ausgabe, wie ihn die Detailseite ohne `?mmid` zeigt. Unbekannte IDs fehlen
 * in der Map. Migration 0019 rechnet die Push-Abos genauso um.
 */
export async function legacyFavoriteKeys(
  mealIds: string[]
): Promise<Map<string, string>> {
  if (mealIds.length === 0) {
    return new Map();
  }
  const rows = await db
    .selectDistinctOn([mensaMeal.mealId], {
      mealId: mensaMeal.mealId,
      key: mensaMeal.dishKey,
    })
    .from(mensaMeal)
    .where(inArray(mensaMeal.mealId, mealIds))
    .orderBy(mensaMeal.mealId, desc(mensaMeal.date), asc(mensaMeal.id));
  return new Map(rows.map((row) => [row.mealId, row.key]));
}

/**
 * Favoriten vom Browser in Schlüssel übersetzen: Gericht-IDs (ältere Seiten
 * im Cache schicken noch die) werden umgerechnet, im Admin zusammengelegte
 * Schlüssel umgeleitet (`dish_key_alias`), alles andere bleibt.
 * Doppelte fallen weg, die Reihenfolge bleibt.
 */
export async function toFavoriteKeys(values: string[]): Promise<string[]> {
  const legacy = await legacyFavoriteKeys(values);
  const keys = values.map((value) => legacy.get(value) ?? value);
  const aliases = await resolveAliases(keys);
  return [...new Set(keys.map((key) => aliases.get(key) ?? key))];
}
