import { asc, eq, inArray, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import { toUtcDate } from "@/lib/dates";
import { meal, mealRating, mensa, mensaMeal } from "@/lib/db/schema/schema";
import { generateFlags } from "@/lib/meal-flags";
import { mensaDisplayName } from "@/lib/mensa-info";
import { db } from "../db";
import { logError } from "../log";
import { localizeTexts } from "../translations/localize";

function selectMealsOfDay(isoDay: string) {
  const day = toUtcDate(isoDay);
  // Durchschnittsbewertung je Gerichtsschlüssel (für Anzeige und
  // Sortierung), nur für die Ausgaben dieses Tages
  const ratings = db
    .select({
      dishKey: mealRating.dishKey,
      avg: sql<string>`avg(${mealRating.value})`.as("rating_avg"),
      count: sql<number>`count(*)::int`.as("rating_count"),
    })
    .from(mealRating)
    .where(
      inArray(
        mealRating.dishKey,
        db
          .select({ key: mensaMeal.dishKey })
          .from(mensaMeal)
          .where(eq(mensaMeal.date, day))
      )
    )
    .groupBy(mealRating.dishKey)
    .as("ratings");
  return db
    .select({
      mensaId: mensa.id,
      mensaName: mensa.name,
      mensaSlug: mensa.slug,
      id: meal.id,
      // Text dieser Ausgabe: die API wandelt ihn je Tag ab
      name: mensaMeal.name,
      subtitle: mensaMeal.subtitle,
      imgPath: meal.imgPath,
      ingredients: mensaMeal.ingredients,
      extras: mensaMeal.extras,
      priceStud: meal.priceStud,
      priceWork: meal.priceWork,
      priceGuest: meal.priceGuest,
      mensaMealId: mensaMeal.id,
      dishKey: mensaMeal.dishKey,
      ratingAvg: ratings.avg,
      ratingCount: ratings.count,
    })
    .from(mensaMeal)
    .innerJoin(mensa, eq(mensaMeal.mensaId, mensa.id))
    .innerJoin(meal, eq(mensaMeal.mealId, meal.id))
    .leftJoin(ratings, eq(ratings.dishKey, mensaMeal.dishKey))
    .where(eq(mensaMeal.date, day))
    .orderBy(asc(mensa.name), asc(mensaMeal.name));
}

/**
 * Speiseplan eines Tages, gruppiert nach Mensa (alphabetisch), Gerichtsnamen
 * in der Sprache der Seite (src/server/translations; Reihenfolge innerhalb
 * der Mensa bleibt die des deutschen Namens).
 *
 * Wirft bei DB-Fehlern, statt `[]` zurückzugeben: Eine leere Seite darf nicht
 * im Route Cache landen.
 */
export async function getMealsForDate(
  isoDay: string,
  locale: Locale = "de"
): Promise<MensaMealGroup[]> {
  let rows: Awaited<ReturnType<typeof selectMealsOfDay>>;
  try {
    rows = await selectMealsOfDay(isoDay);
  } catch (error) {
    logError({
      message: "Error getting meals for date",
      ctx: { isoDay, error },
      source: "queries",
    });
    throw error;
  }

  const groups = new Map<string, MensaMealGroup>();
  for (const {
    mensaId: id,
    mensaName,
    mensaSlug,
    ratingAvg,
    ratingCount,
    ...row
  } of rows) {
    let group = groups.get(id);
    if (!group) {
      group = {
        id,
        name: mensaDisplayName(mensaSlug, mensaName),
        slug: mensaSlug,
        meals: [],
      };
      groups.set(id, group);
    }
    const rating =
      ratingAvg && ratingCount
        ? { value: Math.round(Number(ratingAvg) * 10) / 10, count: ratingCount }
        : null;
    group.meals.push({ ...row, rating, flags: generateFlags(row) });
  }
  // eine Abfrage für alle Mensen; Reihenfolge nach Anzeigename (wie die
  // Mensa-Leiste, getVisibleMensen)
  const result = [...groups.values()].sort((a, b) =>
    a.name.localeCompare(b.name, "de")
  );
  const localized = await localizeTexts(
    result.flatMap((group) => group.meals),
    locale
  );
  let offset = 0;
  for (const group of result) {
    const end = offset + group.meals.length;
    group.meals = localized.slice(offset, end);
    offset = end;
  }
  return result;
}
