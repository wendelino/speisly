import { and, count, desc, eq, gte, inArray, or, sql } from "drizzle-orm";
import type { dishTextSource } from "@/lib/db/schema/enums";
import {
  commentReport,
  dishText,
  meal,
  mealRating,
  mensa,
  mensaMeal,
} from "@/lib/db/schema/schema";
import { likeCount } from "../comment-likes";
import { db } from "../db";
import { findMergeSuggestions } from "../pipeline/dish/curate";
import { newDishKey } from "../pipeline/dish/key";

/**
 * Admin: Zuordnungen von Texten zu Gerichtsschlüsseln (`dish_text`,
 * src/server/pipeline/dish). Korrigieren: pipeline/dish/curate.ts.
 */

export type DishTextSource = (typeof dishTextSource.enumValues)[number];
export type DishTextFilter = DishTextSource | "zusammengefuehrt" | "all";

const PAGE = 200;

/** Zuordnung mit Gericht (nur bei Scope `meal:…`) und ob sie trennbar ist */
export type AdminDishText = Awaited<ReturnType<typeof selectDishTexts>>[number];

function selectDishTexts() {
  return db
    .select({
      scope: dishText.scope,
      text: dishText.text,
      label: dishText.label,
      dishKey: dishText.dishKey,
      source: dishText.source,
      similarity: dishText.similarity,
      matched: dishText.matched,
      syncRunId: dishText.syncRunId,
      createdAt: dishText.createdAt,
      mealId: meal.id,
      mealName: meal.name,
    })
    .from(dishText)
    .leftJoin(meal, sql`${dishText.scope} = 'meal:' || ${meal.id}`);
}

/** Text hat nicht seinen eigenen Schlüssel (wurde einem anderen zugeordnet) */
function isMerged(entry: Pick<AdminDishText, "scope" | "text" | "dishKey">) {
  return entry.dishKey !== newDishKey(entry);
}

function withMerged<T extends AdminDishText>(rows: T[]) {
  return rows.map((row) => ({ ...row, merged: isMerged(row) }));
}

/**
 * Zuordnungen, neueste zuerst. `zusammengefuehrt`: Tippfehler, KI und
 * Admin-Entscheidungen, die einen fremden Schlüssel übernommen haben.
 */
export async function listDishTexts(filter: DishTextFilter, limit = PAGE) {
  const condition =
    filter === "all"
      ? undefined
      : filter === "zusammengefuehrt"
        ? inArray(dishText.source, ["tippfehler", "ki", "admin"])
        : eq(dishText.source, filter);
  const rows = withMerged(
    await selectDishTexts()
      .where(condition)
      .orderBy(desc(dishText.createdAt))
      .limit(limit)
  );
  return filter === "zusammengefuehrt"
    ? rows.filter((row) => row.merged)
    : rows;
}

/** Was ein Sync-Lauf zugeordnet hat */
export async function listRunDishTexts(syncRunId: string) {
  return withMerged(
    await selectDishTexts()
      .where(eq(dishText.syncRunId, syncRunId))
      .orderBy(dishText.source, dishText.label)
  );
}

/**
 * Schlüssel eines Gerichts mit ihren Texten und Zahlen: alle Texte im Scope
 * des Gerichts und die Sammelnamen-Scopes, unter denen es lief (Tagessuppen).
 */
export async function getMealDishKeys(mealId: string) {
  const servedKeys = db
    .selectDistinct({ key: mensaMeal.dishKey })
    .from(mensaMeal)
    .where(eq(mensaMeal.mealId, mealId));
  // Bewertungen bleiben, auch wenn der Sync ihre Ausgabe entfernt
  const ratedKeys = db
    .selectDistinct({ key: mealRating.dishKey })
    .from(mealRating)
    .where(eq(mealRating.mealId, mealId));
  const texts = withMerged(
    await selectDishTexts()
      .where(
        or(
          eq(dishText.scope, `meal:${mealId}`),
          inArray(dishText.dishKey, servedKeys),
          inArray(dishText.dishKey, ratedKeys)
        )
      )
      .orderBy(dishText.createdAt)
  );
  const keys = [...new Set(texts.map((t) => t.dishKey))];
  const stats = await dishKeyStats(keys, mealId);
  return keys.map((key) => {
    const entries = texts.filter((t) => t.dishKey === key);
    return {
      key,
      scope: entries[0].scope,
      entries,
      ...(stats.get(key) ?? { servings: 0, mealServings: 0, ratings: 0 }),
    };
  });
}

/**
 * Alle Bewertungen der Schlüssel eines Gerichts (auch über andere Gerichte
 * mit demselben Schlüssel), neueste zuerst. Für den Bewertungs-Tab der
 * Admin-Gerichtsseite.
 */
export function getDishKeyRatings(keys: string[]) {
  if (keys.length === 0) {
    return Promise.resolve([]);
  }
  return db
    .select({
      id: mealRating.id,
      dishKey: mealRating.dishKey,
      mealId: mealRating.mealId,
      mealName: meal.name,
      mensaName: mensa.name,
      servingDate: mealRating.servingDate,
      ratedName: mealRating.ratedName,
      ratedSubtitle: mealRating.ratedSubtitle,
      value: mealRating.value,
      valuePrice: mealRating.value_price,
      valueQuantity: mealRating.value_quantity,
      valueTaste: mealRating.value_taste,
      comment: mealRating.comment,
      status: mealRating.commentStatus,
      moderatedAt: mealRating.commentModeratedAt,
      locale: mealRating.commentLocale,
      updatedAt: mealRating.updatedAt,
      likes: likeCount,
      openReports: sql<number>`(select count(*) from ${commentReport} where ${commentReport.ratingId} = ${mealRating.id} and ${commentReport.resolvedAt} is null and ${mealRating.comment} is not null)::int`,
    })
    .from(mealRating)
    .innerJoin(meal, eq(meal.id, mealRating.mealId))
    .leftJoin(mensa, eq(mensa.id, mealRating.mensaId))
    .where(inArray(mealRating.dishKey, keys))
    .orderBy(desc(mealRating.updatedAt));
}

export type AdminKeyRating = Awaited<
  ReturnType<typeof getDishKeyRatings>
>[number];

/** Ausgaben (gesamt und dieses Gerichts) und Bewertungen je Schlüssel */
async function dishKeyStats(keys: string[], mealId: string) {
  if (keys.length === 0) {
    return new Map<
      string,
      { servings: number; mealServings: number; ratings: number }
    >();
  }
  const [servings, ratings] = await Promise.all([
    db
      .select({
        key: mensaMeal.dishKey,
        servings: count(),
        mealServings: sql<number>`count(*) filter (where ${mensaMeal.mealId} = ${mealId})::int`,
      })
      .from(mensaMeal)
      .where(inArray(mensaMeal.dishKey, keys))
      .groupBy(mensaMeal.dishKey),
    db
      .select({ key: mealRating.dishKey, ratings: count() })
      .from(mealRating)
      .where(inArray(mealRating.dishKey, keys))
      .groupBy(mealRating.dishKey),
  ]);
  const ratingsByKey = new Map(ratings.map((r) => [r.key, r.ratings]));
  const servingsByKey = new Map(servings.map((s) => [s.key, s]));
  return new Map(
    keys.map((key) => [
      key,
      {
        servings: servingsByKey.get(key)?.servings ?? 0,
        mealServings: servingsByKey.get(key)?.mealServings ?? 0,
        ratings: ratingsByKey.get(key) ?? 0,
      },
    ])
  );
}

/** Zuordnungen der letzten Tage je Quelle (Übersicht) */
export async function recentDishTextCounts(days = 7) {
  const rows = await db
    .select({ source: dishText.source, count: count() })
    .from(dishText)
    .where(
      and(
        gte(dishText.createdAt, sql`now() - make_interval(days => ${days})`),
        inArray(dishText.source, ["neu", "tippfehler", "ki", "admin"])
      )
    )
    .groupBy(dishText.source);
  return Object.fromEntries(rows.map((r) => [r.source, r.count])) as Partial<
    Record<DishTextSource, number>
  >;
}

/** Gericht zu einem Scope `meal:<id>` (Sammelnamen: null) */
function mealIdOfScope(scope: string): string | null {
  return scope.startsWith("meal:") ? scope.slice("meal:".length) : null;
}

/** Vorschläge zum Zusammenlegen (curate.ts) mit Namen der Gerichte */
export async function listMergeSuggestions(limit = 100) {
  const suggestions = await findMergeSuggestions(limit);
  const mealIds = [
    ...new Set(
      suggestions.flatMap((s) => {
        const mealId = mealIdOfScope(s.scope);
        return mealId ? [mealId] : [];
      })
    ),
  ];
  const meals =
    mealIds.length === 0
      ? []
      : await db
          .select({ id: meal.id, name: meal.name })
          .from(meal)
          .where(inArray(meal.id, mealIds));
  const names = new Map(meals.map((m) => [m.id, m.name]));
  return suggestions.map((s) => {
    const mealId = mealIdOfScope(s.scope);
    return {
      ...s,
      mealId,
      mealName: mealId ? (names.get(mealId) ?? null) : null,
    };
  });
}
