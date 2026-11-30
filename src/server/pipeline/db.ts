import { and, gte, inArray, lte, sql } from "drizzle-orm";
import { toIsoDay } from "@/lib/dates";
import {
  dishText,
  meal,
  mealChange,
  mealRating,
  mensa,
  mensaMeal,
  servingRemoval,
} from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import { db } from "../db";
import { logError } from "../log";
import { currentSyncRun } from "../sync-run-context";
import type { KeyedServingChange, KeyedSyncPlan } from "./dish";
import type { MealChange, NewMeal } from "./plan";
import type {
  GetExistingMensaMealsParams,
  MealFieldChange,
  MensaMealRecord,
} from "./types";
import { normalizeDateRange } from "./utils";

/** Zeilen pro INSERT (Postgres erlaubt max. 65 535 Parameter je Statement) */
const CHUNK = 500;

function chunks<T>(items: T[], size = CHUNK): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

/**
 * Gets all existing mensa meals within a date range
 */
export function getExistingMensaMeals({
  date,
}: GetExistingMensaMealsParams): Promise<MensaMealRecord[]> {
  const { from, to } = normalizeDateRange(date);
  return db
    .select({
      id: mensaMeal.id,
      mensaId: mensaMeal.mensaId,
      mealId: mensaMeal.mealId,
      date: mensaMeal.date,
      name: mensaMeal.name,
      subtitle: mensaMeal.subtitle,
      dishKey: mensaMeal.dishKey,
      ingredients: mensaMeal.ingredients,
      extras: mensaMeal.extras,
    })
    .from(mensaMeal)
    .where(
      and(
        gte(mensaMeal.date, new Date(from)),
        lte(mensaMeal.date, new Date(to))
      )
    );
}

/**
 * Lädt bestehende Gerichte zu den Quell-IDs der API (nur für den Sync)
 */
export function getMealsBySrcIds(srcIds: string[]) {
  if (srcIds.length === 0) {
    return Promise.resolve([]);
  }
  return db
    .select({
      name: meal.name,
      id: meal.id,
      imgPath: meal.imgPath,
      priceStud: meal.priceStud,
      priceWork: meal.priceWork,
      priceGuest: meal.priceGuest,
      subtitle: meal.subtitle,
      srcId: meal.srcId,
    })
    .from(meal)
    .where(inArray(meal.srcId, srcIds));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Ein UPDATE … FROM (VALUES …) für Bild und Preise vieler Gerichte */
function batchUpdate(tx: Tx, changes: MealChange[]) {
  const rows = changes.map(
    ({ mealId, values: v }) =>
      sql`(${mealId}, ${v.imgPath ?? null}, ${v.priceStud}::integer, ${v.priceWork}::integer, ${v.priceGuest}::integer)`
  );
  return tx.execute(sql`
    update ${meal} set
      img_path = v.img_path,
      price_stud = v.price_stud, price_work = v.price_work,
      price_guest = v.price_guest, updated_at = now()
    from (values ${sql.join(rows, sql`, `)})
      as v(id, img_path, price_stud, price_work, price_guest)
    where ${meal.id} = v.id`);
}

/**
 * Aktualisiert geänderte Gerichte, im Normalfall mit einem Statement pro
 * 500 Gerichte. Scheitert das, einzeln mit Savepoint, damit nur das
 * betroffene Gericht ausfällt.
 */
async function updateMeals(
  tx: Tx,
  changes: MealChange[]
): Promise<MealChange[]> {
  const applied: MealChange[] = [];
  for (const batch of chunks(changes)) {
    try {
      await tx.transaction((sp) => batchUpdate(sp, batch));
      applied.push(...batch);
      continue;
    } catch {
      // einzeln weiter
    }
    for (const change of batch) {
      try {
        await tx.transaction((sp) => batchUpdate(sp, [change]));
        applied.push(change);
      } catch (error) {
        // Die Ausgaben des Gerichts werden trotzdem abgeglichen. Vorher
        // fielen sie dabei heraus und wurden als „nicht mehr in der API“
        // gelöscht.
        logError({
          message: "Error updating meal",
          ctx: { change, error },
          source: "sync",
        });
      }
    }
  }
  return applied;
}

/**
 * Ein UPDATE … FROM (VALUES …) für Text, Zutaten und Extras vieler Ausgaben.
 * Die Listen gehen als JSON hinein, weil drizzle JS-Arrays im `sql`-Template
 * als Werteliste einsetzt statt als ein Array-Parameter.
 */
function updateServings(tx: Tx, changes: KeyedServingChange[]) {
  const rows = changes.map(
    ({ servingId, dishKey, values: v }) =>
      sql`(${servingId}, ${v.name}, ${v.subtitle}, ${dishKey}, ${JSON.stringify(v.ingredients)}::jsonb, ${JSON.stringify(v.extras)}::jsonb)`
  );
  return tx.execute(sql`
    update ${mensaMeal} set
      name = v.name, subtitle = v.subtitle, dish_key = v.dish_key,
      ingredients = array(select jsonb_array_elements_text(v.ingredients)),
      extras = array(select jsonb_array_elements_text(v.extras)),
      updated_at = now()
    from (values ${sql.join(rows, sql`, `)})
      as v(id, name, subtitle, dish_key, ingredients, extras)
    where ${mensaMeal.id} = v.id`);
}

/**
 * Bewertungen folgen dem korrigierten Text ihrer Ausgabe (Text und
 * Gerichtsschlüssel). Je Nutzer und Schlüssel gibt es eine Bewertung: Hat der
 * Nutzer den neuen Schlüssel schon (oder ziehen zwei seiner Bewertungen
 * dorthin), behält die übrige ihren alten Schlüssel. Gibt die Schlüssel
 * zurück, deren Bewertungen sich dadurch geändert haben (alt und neu).
 */
function followBatch(tx: Tx, batch: KeyedServingChange[]) {
  const rows = batch.map(
    ({ servingId, dishKey, values: v }) =>
      sql`(${servingId}, ${v.name}, ${v.subtitle}, ${dishKey})`
  );
  return tx.execute(sql`
    with v(id, name, subtitle, dish_key) as (values ${sql.join(rows, sql`, `)}),
    cand as (
      select r.id, r.user_id, r.dish_key as prev, v.name, v.subtitle, v.dish_key as next,
             row_number() over (
               partition by r.user_id, v.dish_key
               order by (r.dish_key = v.dish_key) desc, r.updated_at desc, r.id
             ) as n
        from ${mealRating} r join v on r.mensa_meal_id = v.id
    )
    update ${mealRating} as r set
      rated_name = c.name, rated_subtitle = c.subtitle,
      dish_key = case
        when c.n = 1 and not exists (
          select 1 from ${mealRating} o
           where o.user_id = c.user_id and o.dish_key = c.next
             and o.id not in (select id from cand)
        ) then c.next
        else c.prev end
    from cand c
    where r.id = c.id
    returning c.prev as prev, r.dish_key as next`);
}

async function followServingText(
  tx: Tx,
  changes: KeyedServingChange[]
): Promise<Set<string>> {
  const keys = new Set<string>();
  // auch bei gleichem Schlüssel (Tippfehler): der bewertete Text zieht mit
  const textChanges = changes.filter((c) => c.textChanged);
  for (const batch of chunks(textChanges)) {
    try {
      // Savepoint: scheitert das, bleiben die Bewertungen beim alten Text,
      // der Sync selbst läuft weiter
      const result = await tx.transaction((sp) => followBatch(sp, batch));
      for (const row of result.rows as { prev: string; next: string }[]) {
        if (row.prev !== row.next) {
          keys.add(row.prev);
          keys.add(row.next);
        }
      }
    } catch (error) {
      logError({
        message: "Error moving ratings to corrected serving text",
        ctx: { servingIds: batch.map((c) => c.servingId), error },
        source: "sync",
      });
    }
  }
  return keys;
}

/**
 * Text der Gerichte = Text ihrer neuesten Ausgabe. Gibt die Gerichte zurück,
 * deren Text sich dadurch geändert hat (Detailseite, Favoriten neu rendern).
 */
async function refreshMealText(tx: Tx, mealIds: string[]): Promise<string[]> {
  const changed: string[] = [];
  for (const batch of chunks(mealIds)) {
    const ids = sql.join(
      batch.map((id) => sql`${id}`),
      sql`, `
    );
    const result = await tx.execute(sql`
      update ${meal} set name = s.name, subtitle = s.subtitle, updated_at = now()
      from (
        select distinct on (meal_id) meal_id, name, subtitle from ${mensaMeal}
         where meal_id in (${ids}) and name <> ''
         order by meal_id, date desc
      ) as s
      where ${meal.id} = s.meal_id
        and (${meal.name}, ${meal.subtitle}) is distinct from (s.name, s.subtitle)
      returning ${meal.id} as id`);
    changed.push(...(result.rows as { id: string }[]).map((r) => r.id));
  }
  return changed;
}

function insertMealRows(tx: Tx, rows: NewMeal[], syncRunId: string | null) {
  return tx
    .insert(meal)
    .values(rows.map((row) => ({ ...row, syncRunId })))
    .onConflictDoNothing()
    .returning({ id: meal.id });
}

/**
 * Legt neue Gerichte an und gibt die IDs der tatsächlich angelegten zurück.
 * Übersprungen (und geloggt) werden Gerichte, die die DB ablehnt (z. B. zu
 * langer Name) oder die es unter ihrer `src_id` schon gibt. Ein einzelnes
 * fehlerhaftes Gericht blockiert so nicht den ganzen Sync.
 */
async function insertMeals(
  tx: Tx,
  meals: NewMeal[],
  syncRunId: string | null
): Promise<Set<string>> {
  const inserted = new Set<string>();
  const failed = new Set<string>();
  for (const batch of chunks(meals)) {
    let rows: { id: string }[] = [];
    try {
      rows = await tx.transaction((sp) => insertMealRows(sp, batch, syncRunId));
    } catch {
      for (const row of batch) {
        try {
          rows.push(
            ...(await tx.transaction((sp) =>
              insertMealRows(sp, [row], syncRunId)
            ))
          );
        } catch (error) {
          failed.add(row.id);
          logError({
            message: "Error creating meal",
            ctx: { meal: row, error },
            source: "sync",
          });
        }
      }
    }
    for (const row of rows) {
      inserted.add(row.id);
    }
  }
  for (const m of meals) {
    if (!(inserted.has(m.id) || failed.has(m.id))) {
      logError({
        message: "Error creating meal",
        ctx: { meal: m, reason: "conflict" },
        source: "sync",
      });
    }
  }
  return inserted;
}

function changeRows(
  mealId: string,
  logs: MealFieldChange[],
  syncRunId: string | null,
  mensaMealId: string | null = null
) {
  return logs.map((log) => ({
    id: genId(),
    mealId,
    mensaMealId,
    syncRunId,
    ...log,
  }));
}

export type ApplyResult = {
  dates: Set<string>;
  mealIds: Set<string>;
  /** Gerichtsschlüssel, deren Bewertungen der Sync umgehängt hat */
  dishKeys: Set<string>;
  newMensen: number;
  /** tatsächlich geschrieben (ohne übersprungene Gerichte und Konflikte) */
  counts: {
    newMeals: number;
    changedMeals: number;
    newServings: number;
    changedServings: number;
    removedServings: number;
  };
};

/**
 * Schreibt einen Sync-Plan in **einer** Transaktion: Entweder ist der ganze
 * Sync übernommen oder nichts (vorher blieb bei einem Fehler ein halber
 * Speiseplan stehen). Statt ein bis zwei Queries pro Ausgabe sind es wenige
 * Batch-Statements.
 */
export function applySyncPlan(plan: KeyedSyncPlan): Promise<ApplyResult> {
  const syncRunId = currentSyncRun()?.id ?? null;
  return db.transaction(async (tx) => {
    const dates = new Set<string>();
    const mealIds = new Set<string>();
    const changed = (day: string, mealId: string) => {
      dates.add(day);
      mealIds.add(mealId);
    };

    if (plan.newMensen.length > 0) {
      await tx
        .insert(mensa)
        .values(plan.newMensen.map((m) => ({ ...m, syncRunId })));
    }

    const inserted = await insertMeals(tx, plan.newMeals, syncRunId);
    const skippedMeals = new Set(
      plan.newMeals.filter((m) => !inserted.has(m.id)).map((m) => m.id)
    );

    // Entscheidungen der Zuordnung (./dish), ohne die übersprungener
    // Gerichte. ON CONFLICT: ein paralleler Lauf hat den Text schon entschieden
    const skippedScopes = new Set([...skippedMeals].map((id) => `meal:${id}`));
    const dishTexts = plan.dishTexts.filter(
      (row) => !skippedScopes.has(row.scope)
    );
    for (const batch of chunks(dishTexts)) {
      await tx.insert(dishText).values(batch).onConflictDoNothing();
    }

    const changeLog: ReturnType<typeof changeRows> = [];
    const applied = await updateMeals(tx, plan.mealChanges);
    for (const change of applied) {
      changeLog.push(...changeRows(change.mealId, change.logs, syncRunId));
      for (const day of change.dates) {
        changed(day, change.mealId);
      }
    }

    // Neue Ausgaben. ON CONFLICT: existiert die Ausgabe schon (z. B. außerhalb
    // des abgefragten Zeitraums), bleibt sie unverändert und zählt nicht als
    // Änderung.
    const servings = plan.newServings.filter(
      (s) => !skippedMeals.has(s.mealId)
    );
    let newServings = 0;
    for (const batch of chunks(servings)) {
      const rows = await tx
        .insert(mensaMeal)
        .values(batch.map((s) => ({ ...s, syncRunId })))
        .onConflictDoNothing()
        .returning({ mealId: mensaMeal.mealId, date: mensaMeal.date });
      newServings += rows.length;
      for (const row of rows) {
        changed(toIsoDay(row.date), row.mealId);
      }
    }

    // Text, Zutaten und Extras bestehender Ausgaben
    for (const batch of chunks(plan.servingChanges)) {
      await updateServings(tx, batch);
    }
    const dishKeys = await followServingText(tx, plan.servingChanges);
    for (const change of plan.servingChanges) {
      changeLog.push(
        ...changeRows(change.mealId, change.logs, syncRunId, change.servingId)
      );
      changed(change.date, change.mealId);
    }

    // Ausgaben, die die API nicht mehr liefert
    if (plan.removedServings.length > 0) {
      for (const batch of chunks(plan.removedServings)) {
        await tx.delete(mensaMeal).where(
          inArray(
            mensaMeal.id,
            batch.map((s) => s.id)
          )
        );
      }
      const removals = plan.removedServings.map((s) => ({
        id: genId(),
        mealId: s.mealId,
        mensaId: s.mensaId,
        date: toIsoDay(s.date),
        syncRunId,
      }));
      for (const batch of chunks(removals)) {
        await tx.insert(servingRemoval).values(batch);
      }
      for (const s of plan.removedServings) {
        changed(toIsoDay(s.date), s.mealId);
      }
    }

    for (const batch of chunks(changeLog)) {
      await tx.insert(mealChange).values(batch);
    }

    // Text der Gerichte aus der neuesten Ausgabe (auch nach Entfernen)
    const textChanged = await refreshMealText(tx, [
      ...new Set([
        ...plan.mealIds.filter((id) => !skippedMeals.has(id)),
        ...plan.removedServings.map((s) => s.mealId),
      ]),
    ]);
    for (const id of textChanged) {
      mealIds.add(id);
    }

    return {
      dates,
      mealIds,
      dishKeys,
      newMensen: plan.newMensen.length,
      counts: {
        newMeals: inserted.size,
        changedMeals: applied.length,
        newServings,
        changedServings: plan.servingChanges.length,
        removedServings: plan.removedServings.length,
      },
    };
  });
}
