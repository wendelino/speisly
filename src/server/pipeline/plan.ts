import { toIsoDay } from "@/lib/dates";
import type { meal } from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import type {
  MealData,
  MealFieldChange,
  MealRecord,
  MensaMealRecord,
  MensaRecord,
} from "./types";

/**
 * Plant einen Sync vollständig im Speicher: Was muss angelegt, geändert und
 * entfernt werden? Keine DB-Zugriffe. Danach ordnet `assignDishKeys`
 * (./dish) den neuen Texten ihre Gerichtsschlüssel zu, und `applySyncPlan`
 * (./db.ts) schreibt alles in einer Transaktion mit wenigen Batch-Statements.
 *
 * Regeln (Hintergrund: docs/datenpipeline.md):
 * - Ein Gericht ist eine `src_id`. Gerichte mit Studierendenpreis 0 werden
 *   übersprungen, neue Gerichte ohne Namen ebenfalls. Fehlt nur der Gäste-
 *   oder Bedienstetenpreis, wird das Gericht übernommen (Anzeige „–“).
 * - Bestehende Gerichte werden aktualisiert, wenn sich Bild oder Preise
 *   geändert haben, jeweils mit Änderungslog.
 * - Name und Untertitel gehören zur Ausgabe, weil die API sie je Tag
 *   abwandelt. Den Text des Gerichts (neueste Ausgabe) setzt `applySyncPlan`.
 * - Neue Ausgaben (Mensa + Gericht + Tag) werden angelegt. Bei bestehenden
 *   werden Name, Untertitel, Zutaten und Extras abgeglichen (Reihenfolge
 *   egal), jeweils mit Änderungslog. Ein leerer Name aus der API behält den
 *   bisherigen Text.
 * - Ausgaben im Zeitraum, die die API nicht mehr liefert, werden entfernt –
 *   mit Schutzregeln gegen Störungen der API (siehe `guardRemovals`).
 *   Bewertungen bleiben dabei erhalten (Mensa und Tag stehen in der
 *   Bewertung, `mensa_meal_id` wird NULL).
 */

/**
 * Notbremse: Würde ein Sync mehr als diesen Anteil der bestehenden Ausgaben
 * im Zeitraum entfernen (und mindestens `MASS_REMOVAL_MIN`), wird gar nichts
 * entfernt und Alarm geschlagen. Überschreiben: `/api/sync?force=1`.
 */
const MASS_REMOVAL_RATIO = 0.5;
export const MASS_REMOVAL_MIN = 20;

type KeptReason = "day-not-in-api" | "mass-removal";

type ExistingMeal = MealRecord & { srcId: string };

type MealValues = Pick<
  typeof meal.$inferInsert,
  "name" | "subtitle" | "imgPath" | "priceStud" | "priceWork" | "priceGuest"
>;

/** Was der Sync am Gericht selbst abgleicht */
type MealUpdateValues = Omit<MealValues, "name" | "subtitle">;

type ServingValues = Pick<
  MensaMealRecord,
  "name" | "subtitle" | "ingredients" | "extras"
>;

export type NewMeal = MealValues & {
  id: string;
  srcId: string;
  dataSourceSlug: string;
};

export type MealChange = {
  mealId: string;
  /** vollständiger neuer Stand (für das Batch-Update) */
  values: MealUpdateValues;
  fields: Partial<MealUpdateValues>;
  logs: MealFieldChange[];
  /** Tage dieses Syncs, an denen das Gericht angeboten wird */
  dates: string[];
};

export type ServingChange = {
  servingId: string;
  mealId: string;
  /** Tag der Ausgabe (`YYYY-MM-DD`) */
  date: string;
  /** vollständiger neuer Stand (für das Batch-Update) */
  values: ServingValues;
  /** Schlüssel vorher; weicht der neue ab, ziehen die Bewertungen der Ausgabe mit */
  prevDishKey: string;
  /** Name oder Untertitel geändert: Schlüssel neu zuordnen (./dish) */
  textChanged: boolean;
  logs: MealFieldChange[];
};

export type NewServing = ServingValues & {
  id: string;
  mensaId: string;
  mealId: string;
  date: Date;
};

export type InvalidMeal = { meal: MealData; reason: "price" | "name" };

export type SyncPlan = {
  newMensen: MensaRecord[];
  newMeals: NewMeal[];
  mealChanges: MealChange[];
  newServings: NewServing[];
  /** bestehende Ausgaben mit geändertem Text, Zutaten oder Extras */
  servingChanges: ServingChange[];
  removedServings: MensaMealRecord[];
  /** fehlen in der API, werden aber zum Schutz nicht entfernt */
  keptServings: { serving: MensaMealRecord; reason: KeptReason }[];
  /** Notbremse gezogen: wie viele wären entfernt worden, von wie vielen */
  massRemoval: { wouldRemove: number; existing: number } | null;
  /** Studierendenpreis 0 oder neu ohne Namen (geloggt, nicht übernommen) */
  invalidMeals: InvalidMeal[];
  /** `src_id`s mit Ausgaben ohne Namen (bisheriger Text bleibt) */
  emptyNames: string[];
  /** alle Gerichte dieses Syncs (Text des Gerichts neu bestimmen) */
  mealIds: string[];
};

function toCents(price: number): number {
  return Math.round(price * 100);
}

function valuesFrom(data: MealData): MealValues {
  return {
    name: data.name,
    subtitle: data.subtitle,
    imgPath: data.imgPath,
    priceStud: toCents(data.priceStud),
    priceWork: toCents(data.priceWork),
    priceGuest: toCents(data.priceGuest),
  };
}

function updateValues({
  imgPath,
  priceStud,
  priceWork,
  priceGuest,
}: MealValues): MealUpdateValues {
  return { imgPath, priceStud, priceWork, priceGuest };
}

/** Unterschiede zwischen DB-Stand und API-Daten (Felder + Logeinträge) */
function diffMeal(
  current: MealUpdateValues,
  next: MealUpdateValues
): { fields: Partial<MealUpdateValues>; logs: MealFieldChange[] } {
  const fields: Partial<MealUpdateValues> = {};
  const logs: MealFieldChange[] = [];

  if (current.imgPath !== next.imgPath) {
    logs.push({
      field: "img_path",
      prev: current.imgPath ?? "",
      next: next.imgPath ?? "",
    });
    fields.imgPath = next.imgPath;
  }
  if (
    current.priceStud !== next.priceStud ||
    current.priceWork !== next.priceWork ||
    current.priceGuest !== next.priceGuest
  ) {
    logs.push({
      field: "price",
      prev: {
        stud: current.priceStud,
        work: current.priceWork,
        guest: current.priceGuest,
      },
      next: {
        stud: next.priceStud,
        work: next.priceWork,
        guest: next.priceGuest,
      },
    });
    fields.priceStud = next.priceStud;
    fields.priceWork = next.priceWork;
    fields.priceGuest = next.priceGuest;
  }
  return { fields, logs };
}

function sameItems(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sorted = [...b].sort();
  return [...a].sort().every((item, i) => item === sorted[i]);
}

/** Text, Zutaten und Extras einer bestehenden Ausgabe gegen die API, null wenn gleich */
function diffServing(
  serving: MensaMealRecord,
  next: ServingValues
): ServingChange | null {
  const logs: MealFieldChange[] = [];
  for (const field of ["name", "subtitle"] as const) {
    if (serving[field] !== next[field]) {
      logs.push({ field, prev: serving[field], next: next[field] });
    }
  }
  for (const field of ["ingredients", "extras"] as const) {
    if (!sameItems(serving[field], next[field])) {
      logs.push({ field, prev: serving[field], next: next[field] });
    }
  }
  if (logs.length === 0) {
    return null;
  }
  return {
    servingId: serving.id,
    mealId: serving.mealId,
    date: toIsoDay(serving.date),
    values: next,
    prevDishKey: serving.dishKey,
    textChanged: logs.some(
      (log) => log.field === "name" || log.field === "subtitle"
    ),
    logs,
  };
}

function servingKey(mealId: string, mensaId: string, date: Date): string {
  return `${mealId}|${mensaId}|${date.toISOString()}`;
}

/**
 * Entscheidet, welche fehlenden Ausgaben wirklich entfernt werden:
 * 1. nur an Tagen, für die die API überhaupt Einträge geliefert hat. Eine
 *    leere oder lückenhafte Antwort (Störung, Feiertag) löscht nichts.
 * 2. Notbremse bei Massenlöschung (siehe `MASS_REMOVAL_RATIO`).
 */
function guardRemovals(
  missing: MensaMealRecord[],
  {
    apiDates,
    existingCount,
    allowMassRemoval = false,
  }: {
    apiDates: Set<string>;
    existingCount: number;
    allowMassRemoval?: boolean;
  }
): Pick<SyncPlan, "removedServings" | "keptServings" | "massRemoval"> {
  const kept: SyncPlan["keptServings"] = [];
  let candidates: MensaMealRecord[] = [];
  for (const serving of missing) {
    if (apiDates.has(toIsoDay(serving.date))) {
      candidates.push(serving);
    } else {
      kept.push({ serving, reason: "day-not-in-api" });
    }
  }
  let massRemoval: SyncPlan["massRemoval"] = null;
  if (
    !allowMassRemoval &&
    candidates.length >= MASS_REMOVAL_MIN &&
    candidates.length > existingCount * MASS_REMOVAL_RATIO
  ) {
    massRemoval = { wouldRemove: candidates.length, existing: existingCount };
    kept.push(
      ...candidates.map((serving) => ({
        serving,
        reason: "mass-removal" as const,
      }))
    );
    candidates = [];
  }
  return { removedServings: candidates, keptServings: kept, massRemoval };
}

export function planSync({
  data,
  dataSourceSlug,
  mensen,
  existingMeals,
  existingServings,
  apiDates,
  allowMassRemoval = false,
}: {
  data: MealData[];
  dataSourceSlug: string;
  mensen: MensaRecord[];
  existingMeals: ExistingMeal[];
  existingServings: MensaMealRecord[];
  /** Tage mit API-Einträgen; Default: alle Tage aus `data` */
  apiDates?: Set<string>;
  allowMassRemoval?: boolean;
}): SyncPlan {
  const plan: SyncPlan = {
    newMensen: [],
    newMeals: [],
    mealChanges: [],
    newServings: [],
    servingChanges: [],
    removedServings: [],
    keptServings: [],
    massRemoval: null,
    invalidMeals: [],
    emptyNames: [],
    mealIds: [],
  };

  const mensaBySlug = new Map(mensen.map((m) => [m.slug, m]));
  /** `text`: bisheriger Text des Gerichts, für Ausgaben ohne Namen */
  const mealBySrcId = new Map<
    string,
    {
      id: string;
      values: MealUpdateValues;
      text: Pick<MealValues, "name" | "subtitle">;
    }
  >();
  for (const m of existingMeals) {
    if (!mealBySrcId.has(m.srcId)) {
      mealBySrcId.set(m.srcId, {
        id: m.id,
        values: updateValues(m),
        text: { name: m.name, subtitle: m.subtitle },
      });
    }
  }
  const mealIds = new Set<string>();
  const emptyNames = new Set<string>();
  // src_ids, deren Gerichtsdaten dieser Sync schon übernommen hat
  const handledSrcIds = new Set<string>();

  const unmatched = new Map(
    existingServings.map((s) => [servingKey(s.mealId, s.mensaId, s.date), s])
  );
  const seen = new Set<string>();

  for (const mealData of data) {
    const next = valuesFrom(mealData);
    let current = mealBySrcId.get(mealData.src_id);
    if (next.priceStud === 0) {
      plan.invalidMeals.push({ meal: mealData, reason: "price" });
      continue;
    }
    if (!(current || next.name)) {
      plan.invalidMeals.push({ meal: mealData, reason: "name" });
      continue;
    }

    if (handledSrcIds.has(mealData.src_id) && current) {
      // Mehrere API-Gerichte mit derselben src_id (MEAL_SRC_ID_MAPPINGS):
      // Name/Preis/Bild kommen vom ersten, die weiteren liefern nur Ausgaben.
      // Vorher überschrieb jedes das vorige, und weil der Vergleich auf einem
      // veralteten Stand lief, wechselte der Name bei jedem Sync hin und her
      // (jeweils mit Änderungslog).
    } else if (current) {
      const { fields, logs } = diffMeal(current.values, updateValues(next));
      if (logs.length > 0) {
        current.values = { ...current.values, ...fields };
        plan.mealChanges.push({
          mealId: current.id,
          values: current.values,
          fields,
          logs,
          dates: mealData.availability.map((a) => toIsoDay(new Date(a.date))),
        });
      }
    } else {
      const created: NewMeal = {
        id: genId(),
        srcId: mealData.src_id,
        dataSourceSlug,
        ...next,
      };
      plan.newMeals.push(created);
      current = {
        id: created.id,
        values: updateValues(next),
        text: { name: next.name, subtitle: next.subtitle },
      };
      mealBySrcId.set(mealData.src_id, current);
    }
    handledSrcIds.add(mealData.src_id);
    mealIds.add(current.id);

    for (const avail of mealData.availability) {
      let mensaRecord = mensaBySlug.get(avail.mensaSlug);
      if (!mensaRecord) {
        mensaRecord = {
          id: genId(),
          slug: avail.mensaSlug,
          name: avail.mensaName,
        };
        mensaBySlug.set(avail.mensaSlug, mensaRecord);
        plan.newMensen.push(mensaRecord);
      }
      const date = new Date(avail.date);
      const key = servingKey(current.id, mensaRecord.id, date);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const existing = unmatched.get(key);
      if (!avail.name) {
        emptyNames.add(mealData.src_id);
      }
      const text = avail.name
        ? { name: avail.name, subtitle: avail.subtitle }
        : (existing ?? current.text);
      const subtitle = text.subtitle ?? "";
      const values: ServingValues = {
        name: text.name,
        subtitle,
        ingredients: avail.ingredients,
        extras: avail.extras,
      };
      if (existing) {
        unmatched.delete(key);
        const change = diffServing(existing, values);
        if (change) {
          plan.servingChanges.push(change);
        }
        continue;
      }
      plan.newServings.push({
        id: genId(),
        mensaId: mensaRecord.id,
        mealId: current.id,
        date,
        ...values,
      });
    }
  }

  const knownDates =
    apiDates ??
    new Set(
      data.flatMap((m) => m.availability.map((a) => toIsoDay(new Date(a.date))))
    );
  Object.assign(
    plan,
    { mealIds: [...mealIds], emptyNames: [...emptyNames] },
    guardRemovals([...unmatched.values()], {
      apiDates: knownDates,
      existingCount: existingServings.length,
      allowMassRemoval,
    })
  );
  return plan;
}
