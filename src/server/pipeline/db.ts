import { and, gte, inArray, lte, sql } from "drizzle-orm";
import { todayBerlin, toIsoDay, toUtcDate } from "@/lib/dates";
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
import { db, type Tx } from "../db";
import { logError } from "../log";
import { currentSyncRun } from "../sync-run-context";
import type { SyncCounts } from "../sync-runs";
import { chunks as chunksOf } from "../utils";
import type { KeyedServingChange, KeyedSyncPlan } from "./dish";
import type { MealChange, NewMeal } from "./plan";
import type { DateRange, MealFieldChange, MensaMealRecord } from "./types";

/** Zeilen pro INSERT (Postgres erlaubt max. 65 535 Parameter je Statement) */
const CHUNK = 500;

const chunks = <T>(items: T[]) => chunksOf(items, CHUNK);

/**
 * Schreibt `items` je 500 mit einem Statement. Scheitert eines, einzeln mit
 * Savepoint, damit nur das betroffene Element ausfällt (`onError`).
 */
async function writeBatchesOrEach<T, R>(
  tx: Tx,
  items: T[],
  write: (sp: Tx, batch: T[]) => Promise<R[]>,
  onError: (item: T, error: unknown) => void
): Promise<R[]> {
  const out: R[] = [];
  for (const batch of chunks(items)) {
    try {
      out.push(...(await tx.transaction((sp) => write(sp, batch))));
      continue;
    } catch {
      // einzeln weiter
    }
    for (const item of batch) {
      try {
        out.push(...(await tx.transaction((sp) => write(sp, [item]))));
      } catch (error) {
        onError(item, error);
      }
    }
  }
  return out;
}

/** Alle Ausgaben im Zeitraum */
export function getExistingMensaMeals({
  from,
  to,
}: DateRange): Promise<MensaMealRecord[]> {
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
function updateMeals(tx: Tx, changes: MealChange[]): Promise<MealChange[]> {
  return writeBatchesOrEach(
    tx,
    changes,
    async (sp, batch) => {
      await batchUpdate(sp, batch);
      return batch;
    },
    (change, error) => {
      // Die Ausgaben des Gerichts werden trotzdem abgeglichen. Vorher
      // fielen sie dabei heraus und wurden als „nicht mehr in der API“
      // gelöscht.
      logError({
        message: "Error updating meal",
        ctx: { change, error },
        source: "sync",
      });
    }
  );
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

type RatingMove = {
  id: string;
  user_id: string;
  prev: string;
  next: string;
  name: string;
  subtitle: string;
};

/**
 * Welche Bewertungen ihren neuen Schlüssel bekommen. Je Nutzer und Schlüssel
 * gibt es eine Bewertung: Bleibt dort schon eine (`taken` oder eine, die
 * selbst nicht umziehen kann), behält die umziehende ihren alten Schlüssel,
 * was wiederum andere blockieren kann. Tauschen zwei Bewertungen ihre
 * Schlüssel, ziehen beide um.
 */
function resolveMoves(
  rows: RatingMove[],
  taken: { user_id: string; dish_key: string }[]
): Map<string, string> {
  const slot = (userId: string, key: string) => `${userId}\n${key}`;
  const occupied = new Set(taken.map((r) => slot(r.user_id, r.dish_key)));
  const target = new Map<string, string>();
  let moving: RatingMove[] = [];
  for (const row of rows) {
    if (row.prev === row.next) {
      occupied.add(slot(row.user_id, row.prev));
      target.set(row.id, row.prev);
    } else {
      moving.push(row);
    }
  }
  for (;;) {
    const claimed = new Set<string>();
    const stay = moving.filter((row) => {
      const key = slot(row.user_id, row.next);
      if (occupied.has(key) || claimed.has(key)) {
        return true;
      }
      claimed.add(key);
      return false;
    });
    if (stay.length === 0) {
      break;
    }
    for (const row of stay) {
      occupied.add(slot(row.user_id, row.prev));
      target.set(row.id, row.prev);
    }
    moving = moving.filter((row) => !target.has(row.id));
  }
  for (const row of moving) {
    target.set(row.id, row.next);
  }
  return target;
}

/**
 * Bewertungen folgen dem korrigierten Text ihrer Ausgabe (Text und
 * Gerichtsschlüssel, siehe `resolveMoves`). Gibt die Schlüssel zurück, deren
 * Bewertungen sich dadurch geändert haben (alt und neu).
 */
async function followBatch(
  tx: Tx,
  batch: KeyedServingChange[]
): Promise<{ prev: string; next: string }[]> {
  const servings = batch.map(
    ({ servingId, dishKey, values: v }) =>
      sql`(${servingId}, ${v.name}, ${v.subtitle}, ${dishKey})`
  );
  // neueste zuerst: Bei zwei Bewertungen mit demselben Ziel gewinnt sie
  const found = await tx.execute(sql`
    select r.id, r.user_id, r.dish_key as prev, v.dish_key as next, v.name, v.subtitle
      from ${mealRating} r
      join (values ${sql.join(servings, sql`, `)}) as v(id, name, subtitle, dish_key)
        on r.mensa_meal_id = v.id
     order by r.updated_at desc, r.id
       for update of r`);
  const rows = found.rows as RatingMove[];
  if (rows.length === 0) {
    return [];
  }
  const own = new Set(rows.map((row) => row.id));
  const taken = await tx
    .select({
      id: mealRating.id,
      user_id: mealRating.userId,
      dish_key: mealRating.dishKey,
    })
    .from(mealRating)
    .where(
      and(
        inArray(mealRating.userId, [...new Set(rows.map((r) => r.user_id))]),
        inArray(mealRating.dishKey, [...new Set(rows.map((r) => r.next))])
      )
    );
  const target = resolveMoves(
    rows,
    taken.filter((row) => !own.has(row.id))
  );
  const keyOf = (row: RatingMove) => target.get(row.id) ?? row.prev;

  // Der Unique-Index (Nutzer + Schlüssel) gilt Zeile für Zeile, ein Tausch
  // ginge in einem Schritt nicht: umziehende erst auf ihre eigene ID parken
  const moved = rows.filter((row) => keyOf(row) !== row.prev);
  for (const part of chunks(moved)) {
    await tx
      .update(mealRating)
      .set({
        dishKey: sql`${mealRating.id}`,
        // updatedAt soll den Zeitpunkt der Bewertung behalten
        updatedAt: sql`${mealRating.updatedAt}`,
      })
      .where(
        inArray(
          mealRating.id,
          part.map((row) => row.id)
        )
      );
  }
  for (const part of chunks(rows)) {
    const values = part.map(
      (row) => sql`(${row.id}, ${row.name}, ${row.subtitle}, ${keyOf(row)})`
    );
    await tx.execute(sql`
      update ${mealRating} as r set
        rated_name = v.name, rated_subtitle = v.subtitle, dish_key = v.dish_key
      from (values ${sql.join(values, sql`, `)}) as v(id, name, subtitle, dish_key)
      where r.id = v.id`);
  }
  return moved.map((row) => ({ prev: row.prev, next: keyOf(row) }));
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
      const moves = await tx.transaction((sp) => followBatch(sp, batch));
      for (const { prev, next } of moves) {
        keys.add(prev);
        keys.add(next);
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

/**
 * Bild und Preise stehen am Gericht und gelten für alle Tage: Tage ab heute,
 * an denen eines der Gerichte läuft (auch außerhalb des Sync-Zeitraums)
 */
async function upcomingDates(tx: Tx, mealIds: string[]): Promise<string[]> {
  const days = new Set<string>();
  for (const batch of chunks(mealIds)) {
    const rows = await tx
      .selectDistinct({ date: mensaMeal.date })
      .from(mensaMeal)
      .where(
        and(
          inArray(mensaMeal.mealId, batch),
          gte(mensaMeal.date, toUtcDate(todayBerlin()))
        )
      );
    for (const row of rows) {
      days.add(toIsoDay(row.date));
    }
  }
  return [...days];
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
  const failed = new Set<string>();
  const rows = await writeBatchesOrEach(
    tx,
    meals,
    (sp, batch) => insertMealRows(sp, batch, syncRunId),
    (row, error) => {
      failed.add(row.id);
      logError({
        message: "Error creating meal",
        ctx: { meal: row, error },
        source: "sync",
      });
    }
  );
  const inserted = new Set(rows.map((row) => row.id));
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
  counts: Pick<
    SyncCounts,
    | "newMeals"
    | "changedMeals"
    | "newServings"
    | "changedServings"
    | "removedServings"
  >;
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
    for (const day of await upcomingDates(
      tx,
      applied.map((change) => change.mealId)
    )) {
      dates.add(day);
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
