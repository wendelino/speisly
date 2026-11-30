import { and, arrayContains, asc, eq, inArray } from "drizzle-orm";
import { toIsoDay } from "@/lib/dates";
import { dishTranslation, mensaMeal } from "@/lib/db/schema/schema";
import { db } from "../db";
import type { Translate } from "./ai";
import { translate as defaultTranslate } from "./index";
import { translateMissing } from "./run";
import { deleteTranslations } from "./store";
import {
  dishSource,
  extraSource,
  hashOf,
  type SourceText,
  TARGET_LOCALES,
} from "./text";

/**
 * Übersetzungen im Admin (/admin/meal/[id]): ansehen und neu anstoßen, kein
 * Editieren (docs/roadmap.md, Schritt 4).
 */

export type AdminTranslation = {
  locale: string;
  name: string;
  subtitle: string;
  model: string;
  createdAt: Date;
};

export type AdminTranslatedText = SourceText & {
  hash: string;
  /** in der Reihenfolge von TARGET_LOCALES, fehlende Sprachen: null */
  translations: (AdminTranslation | null)[];
};

/** Alle Texte der Ausgaben eines Gerichts mit ihren Übersetzungen */
export async function getMealTranslations(
  mealId: string
): Promise<AdminTranslatedText[]> {
  const servings = await db
    .select({
      name: mensaMeal.name,
      subtitle: mensaMeal.subtitle,
      extras: mensaMeal.extras,
    })
    .from(mensaMeal)
    .where(eq(mensaMeal.mealId, mealId))
    .orderBy(asc(mensaMeal.date));
  const texts = new Map<string, SourceText>();
  for (const serving of servings) {
    const dish = dishSource(serving.name, serving.subtitle);
    texts.set(hashOf(dish), dish);
  }
  for (const serving of servings) {
    for (const extra of serving.extras) {
      const source = extraSource(extra);
      texts.set(hashOf(source), source);
    }
  }
  if (texts.size === 0) {
    return [];
  }
  const rows = await db
    .select()
    .from(dishTranslation)
    .where(inArray(dishTranslation.sourceHash, [...texts.keys()]));
  return [...texts].map(([hash, text]) => ({
    ...text,
    hash,
    translations: TARGET_LOCALES.map((locale) => {
      const row = rows.find(
        (r) => r.sourceHash === hash && r.locale === locale
      );
      return row
        ? {
            locale,
            name: row.name,
            subtitle: row.subtitle,
            model: row.model,
            createdAt: row.createdAt,
          }
        : null;
    }),
  }));
}

/** Tage und Gerichte, auf denen ein Text steht (Cache-Invalidierung) */
async function usesOf(text: SourceText) {
  const rows = await db
    .selectDistinct({ date: mensaMeal.date, mealId: mensaMeal.mealId })
    .from(mensaMeal)
    .where(
      text.kind === "dish"
        ? and(
            eq(mensaMeal.name, text.name),
            eq(mensaMeal.subtitle, text.subtitle)
          )
        : arrayContains(mensaMeal.extras, [text.name])
    );
  return {
    changedDates: [...new Set(rows.map((row) => toIsoDay(row.date)))].sort(),
    changedMealIds: [...new Set(rows.map((row) => row.mealId))].sort(),
  };
}

export type RetranslateResult = {
  changedDates: string[];
  changedMealIds: string[];
  deleted: number;
  rows: number;
  /** Übersetzung gescheitert oder keine KI: Seiten zeigen Deutsch */
  error: string | null;
};

/**
 * Löscht die Übersetzungen eines Texts und übersetzt ihn sofort neu (ohne
 * KI bleibt er deutsch, bis die KI wieder eingerichtet ist).
 */
export async function retranslate(
  text: SourceText,
  translate: Translate | null = defaultTranslate
): Promise<RetranslateResult> {
  const deleted = await deleteTranslations([hashOf(text)]);
  const uses = await usesOf(text);
  if (!translate) {
    return { ...uses, deleted, rows: 0, error: "Keine KI eingerichtet" };
  }
  const result = await translateMissing([text], { translate });
  const failure = result.failed[0]?.error;
  const rejected = result.rejected.map(
    (entry) => `${entry.locale}: ${entry.reason}`
  );
  return {
    ...uses,
    deleted,
    rows: result.rows,
    error: failure
      ? failure instanceof Error
        ? failure.message
        : String(failure)
      : rejected.length > 0
        ? `verworfen: ${rejected.join(", ")}`
        : null,
  };
}
