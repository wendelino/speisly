import { describe, expect, test } from "bun:test";
import type { MensaMealRecord } from "../pipeline/types";
import type { Translate } from "./ai";
import { translateServings } from "./sync";
import { hashOf } from "./text";

function serving(mealId: string, date: string, name: string): MensaMealRecord {
  return {
    id: `${mealId}-${date}`,
    mensaId: "m1",
    mealId,
    date: new Date(`${date}T00:00:00Z`),
    name,
    subtitle: "",
    dishKey: "k",
    ingredients: [],
    extras: [],
  };
}

const DAY = { from: "2026-12-01", to: "2026-12-01" };

describe("translateServings", () => {
  test("without AI nothing happens", async () => {
    let loaded = false;
    const result = await translateServings(DAY, {
      translate: null,
      load: () => {
        loaded = true;
        return Promise.resolve([]);
      },
    });
    expect(result).toEqual({ changedDates: [], changedMealIds: [] });
    expect(loaded).toBe(false);
  });

  test("errors only warn", async () => {
    const result = await translateServings(DAY, {
      translate: () => Promise.reject(new Error("down")),
      load: () => Promise.reject(new Error("db down")),
    });
    expect(result).toEqual({ changedDates: [], changedMealIds: [] });
  });

  test("days and meals of newly translated texts", async () => {
    const tag = "Sync-Übersetzung";
    const servings = [
      serving("a", "2026-12-01", `${tag} A`),
      serving("b", "2026-12-02", `${tag} B`),
    ];
    const translate: Translate = (texts, locales) =>
      Promise.resolve({
        // nur A wird übersetzt (B verworfen)
        rows: texts
          .filter((text) => text.name.endsWith("A"))
          .flatMap((text) =>
            locales.map((locale) => ({
              sourceHash: hashOf(text),
              locale,
              kind: text.kind,
              name: text.name,
              subtitle: "",
              model: "fake",
            }))
          ),
        rejected: [],
      });
    const saved: unknown[] = [];
    const result = await translateServings(
      { from: "2026-12-01", to: "2026-12-02" },
      {
        translate,
        load: () => Promise.resolve(servings),
        existing: () => Promise.resolve(new Set()),
        save: (rows) => {
          saved.push(...rows);
          return Promise.resolve();
        },
      }
    );
    expect(result).toEqual({
      changedDates: ["2026-12-01"],
      changedMealIds: ["a"],
    });
    expect(saved).toHaveLength(8);
  });
});
