import { describe, expect, test } from "bun:test";
import type { SyncPlan } from "../plan";
import { assignDishKeys } from "./index";
import { newDishKey } from "./key";
import type { KnownText } from "./match";
import { dishTextOf } from "./text";

const EMPTY_PLAN: SyncPlan = {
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

function newServing(id: string, date: string, name: string) {
  return {
    id,
    mensaId: "harz",
    mealId: "meal-1",
    date: new Date(date),
    name,
    subtitle: "",
    ingredients: [],
    extras: [],
  };
}

const KNOWN: KnownText[] = [
  {
    ...dishTextOf({
      mealId: "meal-1",
      name: "Qiunoa-Frikadelle",
      subtitle: "",
    }),
    dishKey: "QUINOA",
  },
  {
    ...dishTextOf({
      mealId: "meal-1",
      name: "Waldpilzragout mit Spätzle",
      subtitle: "",
    }),
    dishKey: "PILZ",
  },
];
const loadKnown = () => Promise.resolve(KNOWN);

describe("assignDishKeys", () => {
  test("keys for new servings; only new decisions are stored", async () => {
    const plan = await assignDishKeys(
      {
        ...EMPTY_PLAN,
        newServings: [
          newServing("s1", "2026-11-02", "Qiunoa-Frikadelle"),
          newServing("s2", "2026-11-03", "Quinoa-Frikadelle"),
          newServing("s3", "2026-11-04", "Fischfilet"),
        ],
      },
      { judge: null, loadKnown }
    );
    const fisch = dishTextOf({
      mealId: "meal-1",
      name: "Fischfilet",
      subtitle: "",
    });
    expect(plan.newServings.map((s) => s.dishKey)).toEqual([
      "QUINOA",
      "QUINOA",
      newDishKey(fisch),
    ]);
    expect(plan.dishTexts).toMatchObject([
      { text: "quinoafrikadelle", dishKey: "QUINOA", source: "tippfehler" },
      { text: "fischfilet", source: "neu", label: "Fischfilet" },
    ]);
  });

  test("a changed serving keeps its key unless its text changed", async () => {
    const change = {
      servingId: "s1",
      mealId: "meal-1",
      date: "2026-11-02",
      values: {
        name: "Quinoa-Frikadelle",
        subtitle: "",
        ingredients: [],
        extras: [],
      },
      prevDishKey: "QUINOA",
      logs: [],
    };
    const plan = await assignDishKeys(
      {
        ...EMPTY_PLAN,
        servingChanges: [
          { ...change, textChanged: true },
          {
            ...change,
            servingId: "s2",
            prevDishKey: "OTHER",
            textChanged: false,
          },
        ],
      },
      { judge: null, loadKnown }
    );
    expect(plan.servingChanges.map((c) => c.dishKey)).toEqual([
      "QUINOA",
      "OTHER",
    ]);
  });

  test("the gray zone is asked once; without an answer it is new", async () => {
    const asked: string[][] = [];
    const plan = await assignDishKeys(
      {
        ...EMPTY_PLAN,
        newServings: [
          newServing("s1", "2026-11-02", "Pilzragout mit Spätzle"),
          newServing("s2", "2026-11-03", "Pilzragout mit Spätzle"),
        ],
      },
      {
        loadKnown,
        judge: (cases) => {
          asked.push(cases.map((c) => c.text.label));
          return Promise.resolve(new Map([[cases[0].id, "PILZ"]]));
        },
      }
    );
    expect(asked).toEqual([["Pilzragout mit Spätzle"]]);
    expect(plan.newServings.map((s) => s.dishKey)).toEqual(["PILZ", "PILZ"]);
    expect(plan.dishTexts).toMatchObject([
      {
        text: "pilzragoutmitspaetzle",
        source: "ki",
        matched: "Waldpilzragout mit Spätzle",
      },
    ]);

    const without = await assignDishKeys(
      {
        ...EMPTY_PLAN,
        newServings: [newServing("s1", "2026-11-02", "Pilzragout mit Spätzle")],
      },
      { judge: null, loadKnown }
    );
    expect(without.dishTexts).toMatchObject([{ source: "neu" }]);
  });
});
