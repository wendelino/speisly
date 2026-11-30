import { toIsoDay } from "@/lib/dates";
import { currentSyncRun } from "../../sync-run-context";
import type { NewServing, ServingChange, SyncPlan } from "../plan";
import { type AiJudge, aiJudge } from "./ai";
import { type KnownText, matchDishTexts, resolveOpenCases } from "./match";
import { dishTextRow, loadKnownTexts, type NewDishText } from "./store";
import { type DishText, dishTextId, dishTextOf } from "./text";

/**
 * Pipeline-Stufe zwischen Planen und Schreiben: gibt jeder neuen Ausgabe und
 * jeder Ausgabe mit geändertem Text ihren Gerichtsschlüssel.
 *
 *   Text der Ausgabe (text.ts: Scope + normalisierter Text)
 *     → schon bekannt?                (dish_text, Stufe 1)       → dessen Schlüssel
 *     → Tippfehler eines bekannten?   (similarity.ts, Stufe 2)   → dessen Schlüssel
 *     → Graubereich?                  (ai.ts, Stufe 3, optional) → Schlüssel oder neu
 *     → sonst neuer Schlüssel         (key.ts)
 *
 * Jede Entscheidung außer „exakt“ wird in `dish_text` gespeichert, derselbe
 * Text wird also nur einmal entschieden. Ausgaben, deren Text gleich bleibt,
 * behalten ihren Schlüssel.
 */

export type KeyedNewServing = NewServing & { dishKey: string };
export type KeyedServingChange = ServingChange & { dishKey: string };

export type KeyedSyncPlan = Omit<SyncPlan, "newServings" | "servingChanges"> & {
  newServings: KeyedNewServing[];
  servingChanges: KeyedServingChange[];
  /** neue Entscheidungen für `dish_text` */
  dishTexts: NewDishText[];
};

type Deps = {
  /** null: ohne KI (Graubereich wird ein neues Gericht) */
  judge?: AiJudge | null;
  loadKnown?: (scopes: string[]) => Promise<KnownText[]>;
};

export async function assignDishKeys(
  plan: SyncPlan,
  { judge = aiJudge, loadKnown = loadKnownTexts }: Deps = {}
): Promise<KeyedSyncPlan> {
  const changeText = (change: ServingChange) =>
    dishTextOf({ mealId: change.mealId, ...change.values });

  // der Reihe nach entscheiden, frühere Tage zuerst (match.ts)
  const pending: { text: DishText; date: string }[] = [
    ...plan.servingChanges
      .filter((change) => change.textChanged)
      .map((change) => ({ text: changeText(change), date: change.date })),
    ...plan.newServings.map((serving) => ({
      text: dishTextOf(serving),
      date: toIsoDay(serving.date),
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const texts = pending.map((entry) => entry.text);

  const known = await loadKnown([...new Set(texts.map((t) => t.scope))]);
  const { decisions, open } = matchDishTexts(texts, known);
  const answers = open.length > 0 && judge ? await judge(open) : new Map();
  for (const [id, decision] of resolveOpenCases(open, answers)) {
    decisions.set(id, decision);
  }

  const keyOf = (text: DishText) => {
    const decision = decisions.get(dishTextId(text));
    if (!decision) {
      throw new Error(`no dish key decided for ${dishTextId(text)}`);
    }
    return decision.dishKey;
  };

  const syncRunId = currentSyncRun()?.id ?? null;
  const dishTexts: NewDishText[] = [];
  const stored = new Set<string>();
  for (const text of texts) {
    const id = dishTextId(text);
    const decision = decisions.get(id);
    if (decision && decision.source !== "exakt" && !stored.has(id)) {
      stored.add(id);
      dishTexts.push(dishTextRow(text, decision, syncRunId));
    }
  }
  logDecisions(dishTexts);

  return {
    ...plan,
    newServings: plan.newServings.map((serving) => ({
      ...serving,
      dishKey: keyOf(dishTextOf(serving)),
    })),
    servingChanges: plan.servingChanges.map((change) => ({
      ...change,
      dishKey: change.textChanged
        ? keyOf(changeText(change))
        : change.prevDishKey,
    })),
    dishTexts,
  };
}

function logDecisions(rows: NewDishText[]) {
  const merged = rows.filter((row) => row.source !== "neu");
  if (merged.length === 0) {
    return;
  }
  console.log(
    `[pipeline] ${merged.length} Text(e) einem bekannten Gericht zugeordnet:`,
    merged.map((row) => `${row.label} → ${row.matched} (${row.source})`)
  );
}
