import { logError } from "../log";
import { getVisibleMensen, listMensen } from "../queries/mensen";
import { translateServings } from "../translations/sync";
import { applySyncPlan, getExistingMensaMeals, getMealsBySrcIds } from "./db";
import { assignDishKeys } from "./dish";
import getMealData from "./meine-mensa";
import { planSync } from "./plan";
import type { DateRange } from "./types";
import { DATA_SOURCE_SLUG } from "./types";
import { formatPerformanceTime } from "./utils";

/** Was ein Sync geändert hat – Grundlage für die gezielte Cache-Invalidierung */
export type SyncResult = {
  /** Tage (`YYYY-MM-DD`), deren Speiseplan sich geändert hat */
  changedDates: string[];
  /** Gerichte mit neuen/entfernten Ausgaben oder geänderten Daten */
  changedMealIds: string[];
  /** Gerichtsschlüssel, deren Bewertungen umgehängt wurden (./dish) */
  changedDishKeys?: string[];
};

/** Zahlen eines Daten-Syncs für das Protokoll (src/server/sync-runs.ts) */
export type SyncStats = {
  newMeals: number;
  changedMeals: number;
  newServings: number;
  changedServings: number;
  removedServings: number;
  keptServings: number;
  massRemoval: boolean;
};

/**
 * Datenpipeline: gleicht den Speiseplan im Zeitraum mit meine-mensa.de ab
 * (Hintergrund: docs/datenpipeline.md).
 *
 * 1. Holen      ./meine-mensa.ts  API lesen und in `MealData` umformen
 * 2. Laden      ./db.ts           bestehende Gerichte und Ausgaben (3 Queries)
 * 3. Planen     ./plan.ts         Änderungen im Speicher, ohne DB
 * 4. Zuordnen   ./dish            Gerichtsschlüssel für neue Texte (exakt,
 *                                 Tippfehler, KI)
 * 5. Schreiben  ./db.ts           alles in einer Transaktion
 * 6. Übersetzen ../translations   fehlende Übersetzungen der Texte im
 *                                 Zeitraum (KI, optional, nur Warnungen)
 */
export async function handleSync(
  date: string | DateRange,
  /** `allowMassRemoval`: Notbremse aus plan.ts übergehen (`?force=1`) */
  options: { allowMassRemoval?: boolean } = {}
): Promise<SyncResult & { stats: SyncStats }> {
  const start = performance.now();
  const { data, dates: apiDates } = await getMealData({ date });

  const [mensen, existingMeals, existingServings] = await Promise.all([
    listMensen(),
    getMealsBySrcIds(data.map((item) => item.src_id)),
    getExistingMensaMeals({ date }),
  ]);

  const plan = planSync({
    data,
    dataSourceSlug: DATA_SOURCE_SLUG,
    mensen,
    existingMeals,
    existingServings,
    apiDates: new Set(apiDates),
    allowMassRemoval: options.allowMassRemoval,
  });
  for (const { meal: mealData, reason } of plan.invalidMeals) {
    logError({
      message: reason === "price" ? "Price is 0" : "Meal name is empty",
      ctx: { mealData },
      source: "sync",
      level: "warn",
      notify: false,
    });
  }
  if (plan.emptyNames.length > 0) {
    // bisheriger Text bleibt; nur zur Beobachtung, ob die API das wieder tut
    logError({
      message: "API sent servings without a name",
      ctx: { srcIds: plan.emptyNames },
      source: "sync",
      level: "warn",
      notify: false,
    });
  }
  if (plan.removedServings.length > 0) {
    console.warn("Meals in DB but not in API: ", plan.removedServings.length);
  }
  if (plan.massRemoval) {
    // sofort per Telegram: hier muss jemand nachsehen (Zahlen im ctx)
    logError({
      message:
        "Notbremse: zu viele Ausgaben würden entfernt, nichts entfernt. Prüfen und ggf. /api/sync?force=1",
      ctx: { date, massRemoval: plan.massRemoval },
      source: "sync",
      notify: "immediate",
    });
  }
  const keyed = await assignDishKeys(plan);
  const { dates, mealIds, dishKeys, newMensen, counts } =
    await applySyncPlan(keyed);
  if (newMensen > 0) {
    getVisibleMensen.clear();
  }
  const translated = await translateServings(date);
  for (const day of translated.changedDates) {
    dates.add(day);
  }
  for (const id of translated.changedMealIds) {
    mealIds.add(id);
  }

  const formattedTime = formatPerformanceTime(
    Math.round(performance.now() - start)
  );
  console.log(
    `\n[DAL] Sync completed in ${formattedTime} (${plan.newMeals.length} new meals, ${plan.mealChanges.length} changed, ${plan.newServings.length} new / ${plan.servingChanges.length} changed / ${plan.removedServings.length} removed servings, ${plan.keptServings.length} kept)`
  );

  return {
    changedDates: [...dates].sort(),
    changedMealIds: [...mealIds].sort(),
    changedDishKeys: [...dishKeys].sort(),
    stats: {
      ...counts,
      keptServings: plan.keptServings.length,
      massRemoval: plan.massRemoval !== null,
    },
  };
}
