import { asc, inArray } from "drizzle-orm";
import { dishText } from "@/lib/db/schema/schema";
import { db } from "../../db";
import { chunks } from "../../utils";
import type { Decision, KnownText } from "./match";
import type { DishText } from "./text";

/** Neue Zeile für `dish_text` (geschrieben in applySyncPlan, pipeline/db.ts) */
export type NewDishText = typeof dishText.$inferInsert;

/** Bekannte Texte der Scopes, älteste zuerst (gewinnen bei Gleichstand) */
export async function loadKnownTexts(scopes: string[]): Promise<KnownText[]> {
  if (scopes.length === 0) {
    return [];
  }
  const rows: KnownText[] = [];
  // inArray mit sehr vielen Werten sprengt die Parametergrenze von Postgres
  for (const batch of chunks(scopes, 1000)) {
    rows.push(
      ...(await db
        .select({
          scope: dishText.scope,
          text: dishText.text,
          label: dishText.label,
          dishKey: dishText.dishKey,
        })
        .from(dishText)
        .where(inArray(dishText.scope, batch))
        .orderBy(asc(dishText.createdAt), asc(dishText.text)))
    );
  }
  return rows;
}

export function dishTextRow(
  text: DishText,
  decision: Decision,
  syncRunId: string | null
): NewDishText {
  if (decision.source === "exakt") {
    throw new Error("exact matches are already stored");
  }
  return {
    scope: text.scope,
    text: text.text,
    label: text.label.slice(0, 255),
    dishKey: decision.dishKey,
    source: decision.source,
    similarity: decision.similarity,
    matched: decision.matched?.slice(0, 255) ?? null,
    syncRunId,
  };
}
