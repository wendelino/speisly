import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { toIsoDay } from "@/lib/dates";
import {
  dishKeyAlias,
  dishText,
  mealRating,
  mensaMeal,
  pushSubscription,
} from "@/lib/db/schema/schema";
import { db } from "../../db";
import { newDishKey } from "./key";
import { compareDishTexts, isTypo } from "./similarity";
import { dishTextOf } from "./text";

/**
 * Zuordnungen im Admin korrigieren (src/pages/admin/dishes.astro, Gericht-
 * und Lauf-Seite):
 *
 * - **Zusammenlegen**: zwei Schlüssel desselben Scopes werden einer. Texte,
 *   Ausgaben, Bewertungen und Push-Favoriten ziehen um; für Favoriten im
 *   Browser bleibt eine Umleitung (`dish_key_alias`).
 * - **Trennen**: ein Text bekommt wieder seinen eigenen Schlüssel (md5 von
 *   Scope und Text), seine Ausgaben und die Bewertungen dieses Texts ziehen mit.
 *
 * Je Nutzer und Schlüssel gibt es eine Bewertung: Hat jemand beide Schlüssel
 * bewertet, bleibt die am Ziel, die andere behält ihren alten Schlüssel
 * (gelöscht wird nichts, wie in Migration 0018).
 *
 * Gibt zurück, was sich geändert hat, für die Cache-Invalidierung
 * (`tagsForSync`, cache-policy.ts).
 */

export type CurateResult = {
  changedDates: string[];
  changedMealIds: string[];
  changedDishKeys: string[];
};

export type CurateError = "not-found" | "same-key" | "other-scope" | "own-key";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function result(
  servings: { mealId: string; date: Date }[],
  keys: string[]
): CurateResult {
  return {
    changedDates: [...new Set(servings.map((s) => toIsoDay(s.date)))].sort(),
    changedMealIds: [...new Set(servings.map((s) => s.mealId))].sort(),
    changedDishKeys: [...new Set(keys)].sort(),
  };
}

/** Scope der Texte eines Schlüssels (ein Schlüssel gehört zu genau einem) */
async function scopeOf(tx: Tx, key: string): Promise<string | null> {
  const [row] = await tx
    .select({ scope: dishText.scope })
    .from(dishText)
    .where(eq(dishText.dishKey, key))
    .limit(1);
  return row?.scope ?? null;
}

/** Bewertungen umhängen, außer der Nutzer hat am Ziel schon eine */
function moveRatings(tx: Tx, ids: string[], to: string) {
  if (ids.length === 0) {
    return Promise.resolve();
  }
  return tx.execute(sql`
    update ${mealRating} as r set dish_key = ${to}
     where r.id in (${sql.join(
       ids.map((id) => sql`${id}`),
       sql`, `
     )})
       and not exists (
         select 1 from ${mealRating} o
          where o.user_id = r.user_id and o.dish_key = ${to}
       )`);
}

export function mergeDishKeys(
  from: string,
  to: string
): Promise<CurateResult | CurateError> {
  if (from === to) {
    return Promise.resolve("same-key");
  }
  return db.transaction(async (tx) => {
    const [fromScope, toScope] = await Promise.all([
      scopeOf(tx, from),
      scopeOf(tx, to),
    ]);
    if (!(fromScope && toScope)) {
      return "not-found";
    }
    if (fromScope !== toScope) {
      return "other-scope";
    }
    const [target] = await tx
      .select({ label: dishText.label })
      .from(dishText)
      .where(eq(dishText.dishKey, to))
      .orderBy(asc(dishText.createdAt))
      .limit(1);

    await tx
      .update(dishText)
      .set({
        dishKey: to,
        source: "admin",
        matched: target?.label ?? null,
        similarity: null,
      })
      .where(eq(dishText.dishKey, from));
    const servings = await tx
      .update(mensaMeal)
      .set({ dishKey: to })
      .where(eq(mensaMeal.dishKey, from))
      .returning({ mealId: mensaMeal.mealId, date: mensaMeal.date });
    const ratings = await tx
      .select({ id: mealRating.id })
      .from(mealRating)
      .where(eq(mealRating.dishKey, from));
    await moveRatings(
      tx,
      ratings.map((r) => r.id),
      to
    );
    // Push-Favoriten: ersetzen, Doppelte fallen weg, Reihenfolge bleibt
    await tx.execute(sql`
      update ${pushSubscription} set favorites = (
        select coalesce(array_agg(k order by first), '{}') from (
          select k, min(n) as first
            from unnest(array_replace(favorites, ${from}, ${to})) with ordinality as u(k, n)
           group by k
        ) as d
      )
      where ${from} = any(favorites)`);
    // Umleitung für Favoriten im Browser; ältere Umleitungen auf `from` gleich mit
    await tx
      .update(dishKeyAlias)
      .set({ toKey: to })
      .where(eq(dishKeyAlias.toKey, from));
    await tx.delete(dishKeyAlias).where(eq(dishKeyAlias.fromKey, to));
    await tx
      .insert(dishKeyAlias)
      .values({ fromKey: from, toKey: to })
      .onConflictDoUpdate({ target: dishKeyAlias.fromKey, set: { toKey: to } });

    return result(servings, [from, to]);
  });
}

export function splitDishText(
  scope: string,
  text: string
): Promise<CurateResult | CurateError> {
  return db.transaction(async (tx) => {
    const [entry] = await tx
      .select()
      .from(dishText)
      .where(and(eq(dishText.scope, scope), eq(dishText.text, text)));
    if (!entry) {
      return "not-found";
    }
    const own = newDishKey(entry);
    if (entry.dishKey === own) {
      return "own-key";
    }
    const from = entry.dishKey;
    const isThisText = (s: {
      mealId: string;
      name: string;
      subtitle: string;
    }) => {
      const t = dishTextOf(s);
      return t.scope === scope && t.text === text;
    };

    await tx
      .update(dishText)
      .set({ dishKey: own, source: "admin", matched: null, similarity: null })
      .where(and(eq(dishText.scope, scope), eq(dishText.text, text)));
    // eine Umleitung von `own` weg (früher zusammengelegt) gilt nicht mehr
    await tx.delete(dishKeyAlias).where(eq(dishKeyAlias.fromKey, own));

    const candidates = await tx
      .select({
        id: mensaMeal.id,
        mealId: mensaMeal.mealId,
        name: mensaMeal.name,
        subtitle: mensaMeal.subtitle,
        date: mensaMeal.date,
      })
      .from(mensaMeal)
      .where(eq(mensaMeal.dishKey, from));
    const servings = candidates.filter(isThisText);
    if (servings.length > 0) {
      await tx
        .update(mensaMeal)
        .set({ dishKey: own })
        .where(
          inArray(
            mensaMeal.id,
            servings.map((s) => s.id)
          )
        );
    }

    const ratings = await tx
      .select({
        id: mealRating.id,
        mealId: mealRating.mealId,
        name: mealRating.ratedName,
        subtitle: mealRating.ratedSubtitle,
      })
      .from(mealRating)
      .where(eq(mealRating.dishKey, from));
    await moveRatings(
      tx,
      ratings.filter(isThisText).map((r) => r.id),
      own
    );

    return result(servings, [from, own]);
  });
}

export type MergeSuggestion = {
  scope: string;
  /** wird aufgelöst */
  from: { key: string; label: string };
  /** bleibt (der ältere Text) */
  to: { key: string; label: string };
  similarity: number;
};

/**
 * Texte mit verschiedenen Schlüsseln, die nach den heutigen Regeln Tippfehler
 * voneinander wären (z. B. aus der Zeit vor `dish_text`: „Qiunoa-“ /
 * „Quinoa-Erbsen-Frikadelle“). Je Schlüsselpaar ein Vorschlag, ähnlichste
 * zuerst.
 */
export async function findMergeSuggestions(
  limit = 100
): Promise<MergeSuggestion[]> {
  const rows = await db
    .select({
      scope: dishText.scope,
      text: dishText.text,
      label: dishText.label,
      dishKey: dishText.dishKey,
    })
    .from(dishText)
    .orderBy(asc(dishText.createdAt), asc(dishText.text));

  const byScope = new Map<string, typeof rows>();
  for (const row of rows) {
    const list = byScope.get(row.scope) ?? [];
    list.push(row);
    byScope.set(row.scope, list);
  }

  const suggestions = new Map<string, MergeSuggestion>();
  for (const [scope, entries] of byScope) {
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const older = entries[i];
        const newer = entries[j];
        if (older.dishKey === newer.dishKey) {
          continue;
        }
        const comparison = compareDishTexts(older.text, newer.text);
        if (!isTypo(comparison)) {
          continue;
        }
        const pair = [older.dishKey, newer.dishKey].sort().join(":");
        const known = suggestions.get(pair);
        if (!known || comparison.similarity > known.similarity) {
          suggestions.set(pair, {
            scope,
            from: { key: newer.dishKey, label: newer.label },
            to: { key: older.dishKey, label: older.label },
            similarity: comparison.similarity,
          });
        }
      }
    }
  }
  return [...suggestions.values()]
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

/**
 * Favoriten-Schlüssel über `dish_key_alias` auflösen. Ein Schritt genügt:
 * `mergeDishKeys` hält die Umleitungen flach.
 */
export async function resolveAliases(
  keys: string[]
): Promise<Map<string, string>> {
  if (keys.length === 0) {
    return new Map();
  }
  const rows = await db
    .select()
    .from(dishKeyAlias)
    .where(inArray(dishKeyAlias.fromKey, [...new Set(keys)]));
  return new Map(rows.map((row) => [row.fromKey, row.toKey]));
}
