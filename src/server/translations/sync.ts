import { toIsoDay } from "@/lib/dates";
import { logError } from "../log";
import { getExistingMensaMeals } from "../pipeline/db";
import type { DateInput } from "../pipeline/types";
import type { Translate } from "./ai";
import { translate as defaultTranslate } from "./index";
import { type RunDeps, translateMissing } from "./run";
import { hashOf, servingSources } from "./text";

/**
 * Pipeline-Stufe nach dem Schreiben (pipeline/index.ts): übersetzt die Texte
 * aller Ausgaben im Zeitraum, die noch keine Übersetzung haben. Nicht nur die
 * neuen: Was beim letzten Lauf scheiterte, versucht dieser erneut. Ohne KI
 * passiert nichts, Fehler sind nur Warnungen (die Seiten zeigen dann
 * Deutsch).
 *
 * Liefert Tage und Gerichte mit neuen Übersetzungen für die
 * Cache-Invalidierung (die Tags gelten für alle Sprachen).
 */

/** höchstens so viele Texte je Lauf; den Rest übernimmt der nächste */
const MAX_TEXTS_PER_SYNC = 200;

type Deps = Pick<RunDeps, "existing" | "save"> & {
  translate?: Translate | null;
  load?: typeof getExistingMensaMeals;
};

export async function translateServings(
  date: DateInput,
  {
    translate = defaultTranslate,
    load = getExistingMensaMeals,
    existing,
    save,
  }: Deps = {}
): Promise<{ changedDates: string[]; changedMealIds: string[] }> {
  const changed = {
    changedDates: [] as string[],
    changedMealIds: [] as string[],
  };
  if (!translate) {
    return changed;
  }
  try {
    const servings = await load({ date });
    const result = await translateMissing(
      servings.flatMap(servingSources),
      { translate, existing, save },
      MAX_TEXTS_PER_SYNC
    );
    for (const { job, error } of result.failed) {
      logError({
        message: "AI dish translation failed",
        ctx: {
          locales: job.locales,
          texts: job.texts.map((text) => text.name),
          error,
        },
        source: "sync",
        level: "warn",
        notify: false,
      });
    }
    if (result.rejected.length > 0) {
      console.warn(
        `[pipeline] ${result.rejected.length} Übersetzung(en) verworfen:`,
        result.rejected.map(
          (entry) => `${entry.locale} ${entry.text.name}: ${entry.reason}`
        )
      );
    }
    if (result.translated.size === 0) {
      return changed;
    }
    console.log(
      `[pipeline] ${result.rows} Übersetzung(en) für ${result.translated.size} Text(e)`
    );
    const dates = new Set<string>();
    const mealIds = new Set<string>();
    for (const serving of servings) {
      if (
        servingSources(serving).some((text) =>
          result.translated.has(hashOf(text))
        )
      ) {
        dates.add(toIsoDay(serving.date));
        mealIds.add(serving.mealId);
      }
    }
    return {
      changedDates: [...dates].sort(),
      changedMealIds: [...mealIds].sort(),
    };
  } catch (error) {
    logError({
      message: "Dish translation stage failed",
      ctx: { date, error },
      source: "sync",
      level: "warn",
      notify: false,
    });
    return changed;
  }
}
