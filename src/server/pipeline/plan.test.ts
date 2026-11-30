import { describe, expect, test } from "bun:test";
import { dishKey } from "./dish/key";
import { MASS_REMOVAL_MIN, planSync } from "./plan";
import type { MealData, MensaMealRecord } from "./types";

const HARZ = { id: "mensa-harz", slug: "harzmensa", name: "Harzmensa" };

/**
 * API-Gericht; `dish`/`side`: Text an diesem Tag (Default: Name/Untertitel
 * des Gerichts)
 */
function mealData(
  srcId: string,
  overrides: Partial<MealData> = {},
  days: {
    date: string;
    slug?: string;
    name?: string;
    dish?: string;
    side?: string;
  }[] = [{ date: "2026-11-02" }]
): MealData {
  const name = overrides.name ?? `Gericht ${srcId}`;
  const subtitle = overrides.subtitle ?? "";
  return {
    src_id: srcId,
    name,
    subtitle,
    imgPath: null,
    priceStud: 2.5,
    priceWork: 4,
    priceGuest: 5.5,
    availability: days.map((d) => ({
      name: d.dish ?? name,
      subtitle: d.side ?? subtitle,
      date: d.date,
      src_mensaId: "1",
      mensaSlug: d.slug ?? "harzmensa",
      mensaName: d.name ?? "Harzmensa",
      ingredients: ["A:Gluten"],
      extras: [],
    })),
    ...overrides,
  };
}

const EXISTING = {
  id: "meal-1",
  srcId: "1",
  name: "Gericht 1",
  subtitle: "",
  imgPath: null,
  priceStud: 250,
  priceWork: 400,
  priceGuest: 550,
};

function serving(mealId: string, date: string, id = `s-${date}`) {
  return {
    id,
    mealId,
    mensaId: HARZ.id,
    date: new Date(date),
    name: "Gericht 1",
    subtitle: "",
    dishKey: dishKey({ mealId, name: "Gericht 1", subtitle: "" }),
    ingredients: ["A:Gluten"],
    extras: [],
  } satisfies MensaMealRecord;
}

const base = {
  dataSourceSlug: "meine-mensa-api",
  mensen: [HARZ],
};

describe("planSync", () => {
  test("nothing to do when API and DB agree", () => {
    const plan = planSync({
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02")],
    });
    expect(plan).toMatchObject({
      newMensen: [],
      newMeals: [],
      mealChanges: [],
      newServings: [],
      servingChanges: [],
      removedServings: [],
      invalidMeals: [],
    });
  });

  test("changed ingredients and extras of an existing serving", () => {
    const data = mealData("1");
    data.availability[0].ingredients = ["G:Milch", "A:Gluten"];
    data.availability[0].extras = ["Salat"];
    const plan = planSync({
      ...base,
      data: [data],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02")],
    });
    expect(plan.servingChanges).toEqual([
      {
        servingId: "s-2026-11-02",
        mealId: "meal-1",
        date: "2026-11-02",
        values: {
          name: "Gericht 1",
          subtitle: "",
          ingredients: ["G:Milch", "A:Gluten"],
          extras: ["Salat"],
        },
        prevDishKey: dishKey({
          mealId: "meal-1",
          name: "Gericht 1",
          subtitle: "",
        }),
        textChanged: false,
        logs: [
          {
            field: "ingredients",
            prev: ["A:Gluten"],
            next: ["G:Milch", "A:Gluten"],
          },
          { field: "extras", prev: [], next: ["Salat"] },
        ],
      },
    ]);
    expect(plan.newServings).toEqual([]);
    expect(plan.removedServings).toEqual([]);
  });

  test("ingredients in a different order are no change", () => {
    const data = mealData("1");
    data.availability[0].ingredients = ["G:Milch", "A:Gluten"];
    const plan = planSync({
      ...base,
      data: [data],
      existingMeals: [EXISTING],
      existingServings: [
        {
          ...serving("meal-1", "2026-11-02"),
          ingredients: ["A:Gluten", "G:Milch"],
        },
      ],
    });
    expect(plan.servingChanges).toEqual([]);
  });

  test("new meal, new mensa, new servings (duplicates once)", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("2", {}, [
          { date: "2026-11-02" },
          { date: "2026-11-02" }, // zweite Theke, gleiche Ausgabe
          { date: "2026-11-03", slug: "neue-mensa", name: "Neue Mensa" },
        ]),
      ],
      existingMeals: [],
      existingServings: [],
    });
    expect(plan.newMeals).toHaveLength(1);
    expect(plan.newMeals[0]).toMatchObject({
      srcId: "2",
      priceStud: 250,
      priceWork: 400,
      priceGuest: 550,
    });
    expect(plan.newMensen).toMatchObject([
      { slug: "neue-mensa", name: "Neue Mensa" },
    ]);
    expect(plan.newServings).toHaveLength(2);
    expect(new Set(plan.newServings.map((s) => s.mealId))).toEqual(
      new Set([plan.newMeals[0].id])
    );
  });

  test("changed meal: fields, logs and the dates it is served", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("1", { priceStud: 2.8, imgPath: "https://x/y.jpg" }, [
          { date: "2026-11-02" },
          { date: "2026-11-03" },
        ]),
      ],
      existingMeals: [EXISTING],
      existingServings: [],
    });
    expect(plan.mealChanges).toEqual([
      {
        mealId: "meal-1",
        values: {
          imgPath: "https://x/y.jpg",
          priceStud: 280,
          priceWork: 400,
          priceGuest: 550,
        },
        fields: {
          imgPath: "https://x/y.jpg",
          priceStud: 280,
          priceWork: 400,
          priceGuest: 550,
        },
        logs: [
          { field: "img_path", prev: "", next: "https://x/y.jpg" },
          {
            field: "price",
            prev: { stud: 250, work: 400, guest: 550 },
            next: { stud: 280, work: 400, guest: 550 },
          },
        ],
        dates: ["2026-11-02", "2026-11-03"],
      },
    ]);
  });

  test("servings missing from the API are removed", () => {
    const gone = serving("meal-1", "2026-11-03", "gone");
    const plan = planSync({
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02"), gone],
      // die API kennt den Tag (andere Gerichte), dieses Gericht fehlt dort
      apiDates: new Set(["2026-11-02", "2026-11-03"]),
    });
    expect(plan.removedServings).toEqual([gone]);
  });

  test("meals with a student price of 0 are skipped (and their servings removed)", () => {
    const plan = planSync({
      ...base,
      data: [mealData("1", { priceStud: 0 })],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02")],
    });
    expect(plan.invalidMeals).toMatchObject([{ reason: "price" }]);
    expect(plan.mealChanges).toEqual([]);
    expect(plan.removedServings).toHaveLength(1);
  });

  test("a missing guest or staff price is taken over (shown as –)", () => {
    const plan = planSync({
      ...base,
      data: [mealData("2", { priceGuest: 0 })],
      existingMeals: [],
      existingServings: [],
    });
    expect(plan.invalidMeals).toEqual([]);
    expect(plan.newMeals).toMatchObject([{ priceStud: 250, priceGuest: 0 }]);
    expect(plan.newServings).toHaveLength(1);
  });

  test("several API meals with one src_id: data from the first, servings from all", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("1", { name: "Apfelstrudel" }, [{ date: "2026-11-02" }]),
        mealData("1", { name: "Apfelstrudel mit Soße" }, [
          { date: "2026-11-03" },
        ]),
      ],
      existingMeals: [{ ...EXISTING, name: "Apfelstrudel" }],
      existingServings: [],
    });
    expect(plan.mealChanges).toEqual([]);
    expect(plan.newServings.map((s) => [s.date.toISOString(), s.name])).toEqual(
      [
        ["2026-11-02T00:00:00.000Z", "Apfelstrudel"],
        ["2026-11-03T00:00:00.000Z", "Apfelstrudel mit Soße"],
      ]
    );
  });

  test("each serving keeps the text of its day, the meal itself is not changed", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("1", { name: "Gemüsecurry", subtitle: "mit Reis" }, [
          { date: "2026-11-02", side: "mit Basmatireis" },
          { date: "2026-11-03", side: "mit Couscous" },
        ]),
      ],
      existingMeals: [{ ...EXISTING, name: "Gemüsecurry", subtitle: "alt" }],
      existingServings: [],
    });
    expect(plan.mealChanges).toEqual([]);
    expect(plan.newServings.map((s) => [s.name, s.subtitle])).toEqual([
      ["Gemüsecurry", "mit Basmatireis"],
      ["Gemüsecurry", "mit Couscous"],
    ]);
    expect(plan.mealIds).toEqual(["meal-1"]);
  });

  test("changed text of an existing serving is updated and logged", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("1", {}, [
          { date: "2026-11-02", dish: "Schweinegulasch", side: "dazu Spätzle" },
        ]),
      ],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02")],
    });
    expect(plan.servingChanges).toMatchObject([
      {
        servingId: "s-2026-11-02",
        values: { name: "Schweinegulasch", subtitle: "dazu Spätzle" },
        prevDishKey: serving("meal-1", "2026-11-02").dishKey,
        textChanged: true,
        logs: [
          { field: "name", prev: "Gericht 1", next: "Schweinegulasch" },
          { field: "subtitle", prev: "", next: "dazu Spätzle" },
        ],
      },
    ]);
  });

  test("unchanged text is no change: the key is not recomputed", () => {
    // Schlüssel sind gespeicherte Entscheidungen (./dish), keine Rechenregel
    const plan = planSync({
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: [
        { ...serving("meal-1", "2026-11-02"), dishKey: "merged-key" },
      ],
    });
    expect(plan.servingChanges).toEqual([]);
  });

  test("a serving without a name keeps its text (or the meal's)", () => {
    const plan = planSync({
      ...base,
      data: [
        mealData("1", {}, [
          { date: "2026-11-02", dish: "", side: "" },
          { date: "2026-11-03", dish: "", side: "" },
        ]),
      ],
      existingMeals: [{ ...EXISTING, name: "Gulasch", subtitle: "mit Klößen" }],
      existingServings: [
        {
          ...serving("meal-1", "2026-11-02"),
          name: "Rindergulasch",
          dishKey: dishKey({
            mealId: "meal-1",
            name: "Rindergulasch",
            subtitle: "",
          }),
        },
      ],
    });
    expect(plan.servingChanges).toEqual([]);
    expect(plan.newServings).toMatchObject([
      { name: "Gulasch", subtitle: "mit Klößen" },
    ]);
    expect(plan.emptyNames).toEqual(["1"]);
  });

  test("a new meal without any name is skipped", () => {
    const plan = planSync({
      ...base,
      data: [mealData("2", { name: "" }, [{ date: "2026-11-02", dish: "" }])],
      existingMeals: [],
      existingServings: [],
    });
    expect(plan.invalidMeals).toMatchObject([{ reason: "name" }]);
    expect(plan.newMeals).toEqual([]);
    expect(plan.newServings).toEqual([]);
  });

  test("guard: days without any API entries are not touched", () => {
    const plan = planSync({
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: [
        serving("meal-1", "2026-11-02"),
        serving("meal-1", "2026-11-03", "other-day"),
      ],
      apiDates: new Set(["2026-11-02"]),
    });
    expect(plan.removedServings).toEqual([]);
    expect(plan.keptServings).toMatchObject([
      { reason: "day-not-in-api", serving: { id: "other-day" } },
    ]);
  });

  test("guard: an empty API answer removes nothing", () => {
    const plan = planSync({
      ...base,
      data: [],
      existingMeals: [EXISTING],
      existingServings: [serving("meal-1", "2026-11-02")],
      apiDates: new Set(),
    });
    expect(plan.removedServings).toEqual([]);
    expect(plan.keptServings).toHaveLength(1);
  });

  test("servings missing from the API are removed even if rated (ratings keep their mensa and day)", () => {
    const plan = planSync({
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: [
        serving("meal-1", "2026-11-02"),
        serving("meal-1", "2026-11-03", "gone"),
      ],
      apiDates: new Set(["2026-11-02", "2026-11-03"]),
    });
    expect(plan.removedServings).toMatchObject([{ id: "gone" }]);
    expect(plan.keptServings).toEqual([]);
  });

  test("guard: emergency brake on mass removal, unless forced", () => {
    const many = Array.from({ length: MASS_REMOVAL_MIN + 5 }, (_, i) =>
      serving("meal-1", "2026-11-02", `s${i}`)
    ).map((s, i) => ({ ...s, mensaId: `m${i}` }));
    const input = {
      ...base,
      data: [mealData("1")],
      existingMeals: [EXISTING],
      existingServings: many,
      apiDates: new Set(["2026-11-02"]),
    };
    const blocked = planSync(input);
    expect(blocked.removedServings).toEqual([]);
    expect(blocked.massRemoval).toEqual({
      wouldRemove: many.length,
      existing: many.length,
    });
    expect(blocked.keptServings.every((k) => k.reason === "mass-removal")).toBe(
      true
    );

    const forced = planSync({ ...input, allowMassRemoval: true });
    expect(forced.removedServings).toHaveLength(many.length);
    expect(forced.massRemoval).toBeNull();
  });
});
