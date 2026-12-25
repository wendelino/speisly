import { and, desc, eq } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import { toIsoDay } from "@/lib/dates";
import { meal, mensa, mensaMeal } from "@/lib/db/schema/schema";
import { generateFlags } from "@/lib/meal-flags";
import { mensaDisplayName } from "@/lib/mensa-info";
import { db } from "../db";
import { logError } from "../log";
import { localizeExtras, localizeText } from "../translations/localize";

/**
 * Gericht inkl. Text und Zutaten einer Ausgabe (`mensaMealId`: die Ausgabe,
 * deren Name, Untertitel, Zutaten und Extras angezeigt werden) – ohne
 * Bewertungen (eigene Query).
 */
export type MealDetail = Meal & {
  servedOn: string;
  /** Anzeigename (lib/mensa-info.ts) */
  mensaName: string;
  mensaId: string;
  mensaSlug: string;
  /** Beilagen in der Sprache der Seite (`extras` bleibt deutsch) */
  extraLabels: { text: string; lang?: "de" }[];
};

/**
 * Lädt ein Gericht mit **einer** Query. Ohne `mensaMealId` werden Zutaten und
 * Extras der neuesten Ausgabe verwendet (deterministisch, damit die Seite
 * unabhängig von `?mmid` gecacht werden kann). Texte in `locale`
 * (src/server/translations), sonst deutsch.
 */
export async function findMeal(
  mealId: string,
  mensaMealId?: string,
  locale: Locale = "de"
): Promise<MealDetail | null> {
  // `%00` in der URL: gibt es nicht, Postgres lehnt das Zeichen ab
  if (`${mealId}${mensaMealId ?? ""}`.includes("\0")) {
    return null;
  }
  const conditions = [eq(meal.id, mealId)];
  if (mensaMealId) {
    conditions.push(eq(mensaMeal.id, mensaMealId));
  }

  try {
    const [row] = await db
      .select({
        id: meal.id,
        // Text der gezeigten Ausgabe (ohne `mensaMealId` die neueste, deren
        // Text auch in `meal` steht)
        name: mensaMeal.name,
        subtitle: mensaMeal.subtitle,
        imgPath: meal.imgPath,
        priceStud: meal.priceStud,
        priceWork: meal.priceWork,
        priceGuest: meal.priceGuest,
        ingredients: mensaMeal.ingredients,
        extras: mensaMeal.extras,
        mensaMealId: mensaMeal.id,
        dishKey: mensaMeal.dishKey,
        date: mensaMeal.date,
        mensaName: mensa.name,
        mensaId: mensa.id,
        mensaSlug: mensa.slug,
      })
      .from(meal)
      .innerJoin(mensaMeal, eq(meal.id, mensaMeal.mealId))
      .innerJoin(mensa, eq(mensa.id, mensaMeal.mensaId))
      .where(and(...conditions))
      .orderBy(desc(mensaMeal.date))
      .limit(1);

    if (!row) {
      return null;
    }
    const { date, ...rest } = row;
    const [text, extraLabels] = await Promise.all([
      localizeText({ name: rest.name, subtitle: rest.subtitle }, locale),
      localizeExtras(rest.extras, locale),
    ]);
    return {
      ...rest,
      ...text,
      mensaName: mensaDisplayName(rest.mensaSlug, rest.mensaName),
      extraLabels,
      servedOn: toIsoDay(date),
      // aus dem deutschen Text („100 g“, „vom Büfett“)
      flags: generateFlags(rest),
    };
  } catch (error) {
    logError({
      message: "Error getting meal",
      ctx: { mealId, mensaMealId, error },
      source: "queries",
    });
    throw error;
  }
}
