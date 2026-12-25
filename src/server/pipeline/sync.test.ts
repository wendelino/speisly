/**
 * Integrationstest für den Sync mit gestubbter meine-mensa.de API.
 * Läuft gegen die Seed-DB in einem Datumsbereich ohne Seed-Daten und räumt
 * danach auf. Die Planung selbst ist in plan.test.ts getestet.
 */
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  setDefaultTimeout,
  test,
} from "bun:test";
import { inArray, sql } from "drizzle-orm";
import { addDays, todayBerlin } from "@/lib/dates";
import { dishText, meal } from "@/lib/db/schema/schema";
import { db } from "../db";
import { handleSync } from "./index";
import type { MeineMensaFoodPlanItem, MeineMensaResponse } from "./types";

const hasDb = Boolean(process.env.DATABASE_URL);
// Jeder Test macht mehrere Syncs mit Dutzenden Queries; gegen eine entfernte
// DB (Tunnel) reichen die 5 s von bun nicht
setDefaultTimeout(30_000);

const DAY_1 = addDays(todayBerlin(), 60);
const DAY_2 = addDays(DAY_1, 1);
const SRC_IDS = [990_001, 990_002, 990_003, 990_004];

const LOCATIONS = [
  { id: 1, name: "Harzmensa" },
  { id: 2, name: "Weinbergmensa" },
  // wird vom Sync ausgeschlossen
  { id: 7, name: "Ausgeschlossene Mensa" },
];

function food(
  id: number,
  price: number,
  name = `Sync-Test ${id}`
): MeineMensaFoodPlanItem["food"] {
  return {
    id,
    name,
    name_2: "mit Testbeilage",
    ingredients: ["51", "A"],
    price_1: price,
    price_2: price + 1.5,
    price_3: price + 3,
    extra_1: "",
    extra_2: "",
    extra_3: "",
    extra_4: "",
    image_url: null,
  };
}

function item(
  planId: number,
  date: string,
  locationId: number,
  f: MeineMensaFoodPlanItem["food"]
): MeineMensaFoodPlanItem {
  return {
    id: planId,
    date,
    counter_id: 1,
    location_id: locationId,
    is_sprint: false,
    food: f,
  };
}

function stubApi(
  data: MeineMensaFoodPlanItem[],
  locations: { id: number; name: string }[] = LOCATIONS
) {
  const response: MeineMensaResponse = {
    data,
    meta: { ingredients: { A: "Gluten" }, markers: { "51": "vegetarisch" } },
  };
  globalThis.fetch = ((input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    if (url.includes("/food_plans")) {
      return Promise.resolve(Response.json(response));
    }
    if (url.includes("/locations")) {
      return Promise.resolve(Response.json(structuredClone(locations)));
    }
    return Promise.reject(new Error(`unexpected fetch ${url}`));
  }) as typeof fetch;
}

async function servingsInRange() {
  const result = await db.execute(sql`
    select m.src_id, me.slug, to_char(mm.date, 'YYYY-MM-DD') as day,
           mm.ingredients, m.price_stud
      from mensa_meal mm
      join meal m on m.id = mm.meal_id
      join mensa me on me.id = mm.mensa_id
     where mm.date between ${`${DAY_1} 00:00:00`}::timestamp and ${`${DAY_2} 00:00:00`}::timestamp
     order by m.src_id, me.slug, mm.date`);
  return result.rows as {
    src_id: string;
    slug: string;
    day: string;
    ingredients: string[];
    price_stud: number;
  }[];
}

async function cleanup() {
  const ids = (
    await db
      .select({ id: meal.id })
      .from(meal)
      .where(inArray(meal.srcId, SRC_IDS.map(String)))
  ).map((m) => m.id);
  if (ids.length > 0) {
    // mensa_meal, meal_change und serving_removal hängen per ON DELETE
    // CASCADE an meal, dish_text nur über den Scope
    await db.delete(meal).where(inArray(meal.id, ids));
    await db.delete(dishText).where(
      inArray(
        dishText.scope,
        ids.map((id) => `meal:${id}`)
      )
    );
  }
}

describe.skipIf(!hasDb)("handleSync (integration, stubbed API)", () => {
  const realFetch = globalThis.fetch;

  beforeAll(cleanup);
  afterAll(async () => {
    globalThis.fetch = realFetch;
    await cleanup();
  });

  test("creates meals and servings, skips excluded locations", async () => {
    stubApi([
      item(1, DAY_1, 1, food(SRC_IDS[0], 3.2)),
      item(2, DAY_1, 2, food(SRC_IDS[0], 3.2)),
      item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
      item(4, DAY_1, 7, food(SRC_IDS[2], 4)),
    ]);
    const result = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(result.changedDates).toEqual([DAY_1, DAY_2]);
    expect(result.changedMealIds).toHaveLength(2);
    // das Gericht der ausgeschlossenen Mensa wird angelegt, aber ohne Ausgabe
    expect(result.stats).toMatchObject({ newMeals: 3, newServings: 3 });

    const rows = await servingsInRange();
    expect(rows.map((r) => [r.src_id, r.slug, r.day])).toEqual([
      [String(SRC_IDS[0]), "harzmensa", DAY_1],
      [String(SRC_IDS[0]), "weinbergmensa", DAY_1],
      [String(SRC_IDS[1]), "harzmensa", DAY_2],
    ]);
    expect(rows[0].ingredients).toEqual(["51:vegetarisch", "A:Gluten"]);
    expect(rows[0].price_stud).toBe(320);
  });

  test("is idempotent", async () => {
    const before = await servingsInRange();
    const result = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(await servingsInRange()).toEqual(before);
    expect(result).toMatchObject({ changedDates: [], changedMealIds: [] });
    expect(result.stats).toMatchObject({
      newMeals: 0,
      changedMeals: 0,
      newServings: 0,
      removedServings: 0,
    });
  });

  test("updates prices and removes servings missing from the API", async () => {
    stubApi([
      item(1, DAY_1, 1, food(SRC_IDS[0], 3.5)),
      item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
    ]);
    const result = await handleSync({ from: DAY_1, to: DAY_2 });
    // Preis von Gericht 1 geändert + Ausgabe in der Weinbergmensa entfernt –
    // beides nur DAY_1; Gericht 2 (DAY_2) ist unverändert
    expect(result.changedDates).toEqual([DAY_1]);
    expect(result.changedMealIds).toHaveLength(1);

    const rows = await servingsInRange();
    expect(rows.map((r) => [r.src_id, r.slug, r.day, r.price_stud])).toEqual([
      [String(SRC_IDS[0]), "harzmensa", DAY_1, 350],
      [String(SRC_IDS[1]), "harzmensa", DAY_2, 250],
    ]);

    expect(result.stats).toMatchObject({ changedMeals: 1, removedServings: 1 });

    const changes = await db.execute(sql`
      select c.field, c.prev, c.next from meal_change c join meal m on m.id = c.meal_id
       where m.src_id = ${String(SRC_IDS[0])}`);
    expect(changes.rows).toEqual([
      {
        field: "price",
        prev: { stud: 320, work: 470, guest: 620 },
        next: { stud: 350, work: 500, guest: 650 },
      },
    ]);
    const removals = await db.execute(sql`
      select r.date::text as day, ms.slug from serving_removal r
        join meal m on m.id = r.meal_id join mensa ms on ms.id = r.mensa_id
       where m.src_id = ${String(SRC_IDS[0])}`);
    expect(removals.rows).toEqual([{ day: DAY_1, slug: "weinbergmensa" }]);
  });

  test("all or nothing: a failing write leaves the DB untouched", async () => {
    const before = await servingsInRange();
    // Mensa-Name über 255 Zeichen: Der Insert der Mensa schlägt fehl, die
    // Preisänderung davor darf dann ebenfalls nicht übernommen werden
    stubApi(
      [
        item(1, DAY_1, 1, food(SRC_IDS[0], 9.9)),
        item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
        item(5, DAY_2, 40, food(SRC_IDS[1], 2.5)),
      ],
      [...LOCATIONS, { id: 40, name: "x".repeat(300) }]
    );
    const error = await handleSync({ from: DAY_1, to: DAY_2 }).then(
      () => null,
      (e: unknown) => e
    );
    expect(error).toBeInstanceOf(Error);
    expect(await servingsInRange()).toEqual(before);
  });

  test("a broken new meal is skipped, the rest is synced", async () => {
    stubApi([
      item(1, DAY_1, 1, food(SRC_IDS[0], 3.6)),
      item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
      // Preis zu groß für integer (Cent)
      item(6, DAY_2, 2, food(SRC_IDS[3], 1e9)),
    ]);
    const result = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(result.changedDates).toEqual([DAY_1]);
    const rows = await servingsInRange();
    expect(rows.map((r) => [r.src_id, r.day, r.price_stud])).toEqual([
      [String(SRC_IDS[0]), DAY_1, 360],
      [String(SRC_IDS[1]), DAY_2, 250],
    ]);
  });

  test("two src_ids may share name, subtitle and image (no meal_unique)", async () => {
    // früher scheiterte das Update von Gericht 2 an meal_unique (Tagessuppen)
    const img = "https://meine-mensa.de/mediathek/same.jpg";
    stubApi([
      item(1, DAY_1, 1, { ...food(SRC_IDS[0], 3.6), image_url: img }),
      item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
    ]);
    await handleSync({ from: DAY_1, to: DAY_2 });
    stubApi([
      item(1, DAY_1, 1, { ...food(SRC_IDS[0], 3.7), image_url: img }),
      item(3, DAY_2, 1, {
        ...food(SRC_IDS[1], 2.5, `Sync-Test ${SRC_IDS[0]}`),
        image_url: img,
      }),
    ]);
    const result = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(result.changedDates).toEqual([DAY_1, DAY_2]);
    const meals = await db.execute(sql`
      select src_id, name, img_path from meal
       where src_id in (${String(SRC_IDS[0])}, ${String(SRC_IDS[1])}) order by src_id`);
    expect(meals.rows).toEqual([
      {
        src_id: String(SRC_IDS[0]),
        name: `Sync-Test ${SRC_IDS[0]}`,
        img_path: img,
      },
      {
        src_id: String(SRC_IDS[1]),
        name: `Sync-Test ${SRC_IDS[0]}`,
        img_path: img,
      },
    ]);
  });

  test("guard: empty or partial API answers delete nothing", async () => {
    const before = await servingsInRange();
    expect(before.length).toBeGreaterThan(0);

    // Störung: API liefert gar nichts
    stubApi([]);
    const empty = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(empty).toMatchObject({ changedDates: [], changedMealIds: [] });
    expect(await servingsInRange()).toEqual(before);

    // lückenhaft: nur DAY_2, DAY_1 bleibt unangetastet
    stubApi([item(3, DAY_2, 1, food(SRC_IDS[1], 2.5))]);
    await handleSync({ from: DAY_1, to: DAY_2 });
    expect(await servingsInRange()).toEqual(before);
  });

  test("a rated serving is removed, its rating survives with mensa and day", async () => {
    const [target] = (
      await db.execute(sql`
        select mm.id, mm.meal_id, mm.mensa_id, mm.date, mm.name, mm.dish_key from mensa_meal mm join meal m on m.id = mm.meal_id
         where m.src_id = ${String(SRC_IDS[0])} limit 1`)
    ).rows as {
      id: string;
      meal_id: string;
      mensa_id: string;
      date: Date;
      name: string;
      dish_key: string;
    }[];
    const userId = "sync-test-user";
    await db.execute(sql`
      insert into "user" (id, ip_hash) values (${userId}, 'sync-test') on conflict do nothing`);
    await db.execute(sql`
      insert into meal_rating (id, meal_id, mensa_meal_id, mensa_id, serving_date, rated_name, dish_key, user_id, value)
      values ('sync-test-rating', ${target.meal_id}, ${target.id}, ${target.mensa_id}, ${target.date}, ${target.name}, ${target.dish_key}, ${userId}, 5)`);
    try {
      // DAY_1 ist bekannt (anderes Gericht), Gericht 1 fehlt aber
      stubApi([
        item(7, DAY_1, 2, food(SRC_IDS[1], 2.5)),
        item(3, DAY_2, 1, food(SRC_IDS[1], 2.5)),
      ]);
      await handleSync({ from: DAY_1, to: DAY_2 });
      const rows = await servingsInRange();
      // der Plan stimmt wieder mit der API überein …
      expect(rows.some((r) => r.src_id === String(SRC_IDS[0]))).toBe(false);
      // … und die Bewertung ist noch da, nur ohne Ausgabe
      const [rating] = (
        await db.execute(sql`
          select mensa_meal_id, mensa_id from meal_rating where id = 'sync-test-rating'`)
      ).rows as { mensa_meal_id: string | null; mensa_id: string }[];
      expect(rating).toEqual({
        mensa_meal_id: null,
        mensa_id: target.mensa_id,
      });
    } finally {
      await db.execute(
        sql`delete from meal_rating where id = 'sync-test-rating'`
      );
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });

  test("changed ingredients of an existing serving are updated and logged", async () => {
    stubApi([item(3, DAY_2, 1, food(SRC_IDS[1], 2.5))]);
    await handleSync({ from: DAY_2, to: DAY_2 });
    stubApi([
      item(3, DAY_2, 1, {
        ...food(SRC_IDS[1], 2.5),
        ingredients: ["A"],
        extra_1: "Salat",
      }),
    ]);
    const result = await handleSync({ from: DAY_2, to: DAY_2 });
    expect(result.changedDates).toEqual([DAY_2]);
    expect(result.stats.changedServings).toBe(1);

    const [row] = (
      await db.execute(sql`
        select mm.id, mm.ingredients, mm.extras from mensa_meal mm
          join meal m on m.id = mm.meal_id
         where m.src_id = ${String(SRC_IDS[1])} and mm.date::date = ${DAY_2}::date`)
    ).rows as { id: string; ingredients: string[]; extras: string[] }[];
    expect(row).toMatchObject({ ingredients: ["A:Gluten"], extras: ["Salat"] });
    const logs = (
      await db.execute(sql`
        select field, prev, next from meal_change
         where mensa_meal_id = ${row.id} and field in ('ingredients', 'extras')
         order by field`)
    ).rows;
    expect(logs).toEqual([
      {
        field: "ingredients",
        prev: ["51:vegetarisch", "A:Gluten"],
        next: ["A:Gluten"],
      },
      { field: "extras", prev: [], next: ["Salat"] },
    ]);

    // unverändert: kein weiterer Eintrag
    const again = await handleSync({ from: DAY_2, to: DAY_2 });
    expect(again.stats.changedServings).toBe(0);
  });

  // ändert Gericht 2 an beiden Tagen, deshalb als letzter Test
  test("each day keeps its own text, the meal shows the newest", async () => {
    const id = SRC_IDS[1];
    const text = async () =>
      (
        await db.execute(sql`
          select to_char(mm.date, 'YYYY-MM-DD') as day, mm.subtitle, m.subtitle as meal_subtitle
            from mensa_meal mm join meal m on m.id = mm.meal_id
           where m.src_id = ${String(id)} order by mm.date`)
      ).rows;
    stubApi([
      item(3, DAY_1, 1, { ...food(id, 2.5), name_2: "mit Basmatireis" }),
      item(8, DAY_2, 1, { ...food(id, 2.5), name_2: "mit Couscous" }),
    ]);
    await handleSync({ from: DAY_1, to: DAY_2 });
    expect(await text()).toEqual([
      {
        day: DAY_1,
        subtitle: "mit Basmatireis",
        meal_subtitle: "mit Couscous",
      },
      { day: DAY_2, subtitle: "mit Couscous", meal_subtitle: "mit Couscous" },
    ]);

    // Sync nur für DAY_1 (wie „today“): DAY_2 und der Text des Gerichts
    // bleiben, kein Hin und Her
    stubApi([
      item(3, DAY_1, 1, { ...food(id, 2.5), name_2: "mit Basmatireis" }),
    ]);
    const today = await handleSync({ from: DAY_1, to: DAY_1 });
    expect(today.stats.changedServings).toBe(0);
    expect(today.changedMealIds).toEqual([]);

    // DAY_2 wird nachträglich geändert: nur diese Ausgabe, mit Log
    const [{ since }] = (await db.execute(sql`select now() as since`)).rows as {
      since: string;
    }[];
    stubApi([
      item(3, DAY_1, 1, { ...food(id, 2.5), name_2: "mit Basmatireis" }),
      item(8, DAY_2, 1, { ...food(id, 2.5), name_2: "mit Bulgur" }),
    ]);
    const edited = await handleSync({ from: DAY_1, to: DAY_2 });
    expect(edited.changedDates).toEqual([DAY_2]);
    expect(await text()).toEqual([
      { day: DAY_1, subtitle: "mit Basmatireis", meal_subtitle: "mit Bulgur" },
      { day: DAY_2, subtitle: "mit Bulgur", meal_subtitle: "mit Bulgur" },
    ]);
    const logs = await db.execute(sql`
      select c.field, c.prev, c.next, c.mensa_meal_id is not null as per_serving
        from meal_change c join meal m on m.id = c.meal_id
       where m.src_id = ${String(id)} and c.field in ('name', 'subtitle')
         and c.created_at >= ${since}`);
    expect(logs.rows).toEqual([
      {
        field: "subtitle",
        prev: "mit Couscous",
        next: "mit Bulgur",
        per_serving: true,
      },
    ]);
  });

  test("a corrected serving text moves its rating to the new dish key", async () => {
    const id = String(SRC_IDS[1]);
    const [target] = (
      await db.execute(sql`
        select mm.id, mm.meal_id, mm.mensa_id, mm.date, mm.name, mm.dish_key from mensa_meal mm
          join meal m on m.id = mm.meal_id
         where m.src_id = ${id} and mm.date::date = ${DAY_2}::date`)
    ).rows as {
      id: string;
      meal_id: string;
      mensa_id: string;
      date: Date;
      name: string;
      dish_key: string;
    }[];
    const userId = "sync-test-user-dishkey";
    await db.execute(sql`
      insert into "user" (id, ip_hash) values (${userId}, 'sync-test') on conflict do nothing`);
    await db.execute(sql`
      insert into meal_rating (id, meal_id, mensa_meal_id, mensa_id, serving_date, rated_name, dish_key, user_id, value)
      values ('sync-test-rating-dishkey', ${target.meal_id}, ${target.id}, ${target.mensa_id}, ${target.date}, ${target.name}, ${target.dish_key}, ${userId}, 4)`);
    try {
      // die API korrigiert den Namen von DAY_2 (anderes Gericht)
      stubApi([
        item(3, DAY_1, 1, {
          ...food(SRC_IDS[1], 2.5),
          name_2: "mit Basmatireis",
        }),
        item(8, DAY_2, 1, {
          ...food(SRC_IDS[1], 2.5, "Sync-Test Tomatensuppe"),
          name_2: "mit Bulgur",
        }),
      ]);
      const result = await handleSync({ from: DAY_1, to: DAY_2 });
      const [serving] = (
        await db.execute(
          sql`select dish_key from mensa_meal where id = ${target.id}`
        )
      ).rows as { dish_key: string }[];
      expect(serving.dish_key).not.toBe(target.dish_key);
      const [rating] = (
        await db.execute(sql`
          select rated_name, dish_key from meal_rating where id = 'sync-test-rating-dishkey'`)
      ).rows;
      expect(rating).toEqual({
        rated_name: "Sync-Test Tomatensuppe",
        dish_key: serving.dish_key,
      });
      // alte und neue Bewertungsseiten werden invalidiert
      expect(result.changedDishKeys).toEqual(
        [target.dish_key, serving.dish_key].sort()
      );
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });

  test("a corrected typo keeps the dish key and is remembered", async () => {
    const id = SRC_IDS[3];
    stubApi([item(20, DAY_1, 1, food(id, 3, "Kürbis-Quinoa-Frikadelle"))]);
    await handleSync({ from: DAY_1, to: DAY_1 });
    const keyOf = async () =>
      (
        (
          await db.execute(sql`
            select mm.dish_key from mensa_meal mm join meal m on m.id = mm.meal_id
             where m.src_id = ${String(id)} and mm.date::date = ${DAY_1}::date`)
        ).rows as { dish_key: string }[]
      )[0].dish_key;
    const before = await keyOf();

    // die API schreibt sich am selben Tag (Tippfehler)
    stubApi([item(20, DAY_1, 1, food(id, 3, "Kürbis-Qiunoa-Frikadelle"))]);
    const result = await handleSync({ from: DAY_1, to: DAY_1 });
    expect(await keyOf()).toBe(before);
    expect(result.changedDishKeys).toEqual([]);
    const rows = (
      await db.execute(sql`
        select dt.text, dt.source, dt.dish_key from dish_text dt
          join meal m on dt.scope = 'meal:' || m.id
         where m.src_id = ${String(id)} order by dt.created_at`)
    ).rows;
    expect(rows).toEqual([
      { text: "kuerbisquinoafrikadelle", source: "neu", dish_key: before },
      {
        text: "kuerbisqiunoafrikadelle",
        source: "tippfehler",
        dish_key: before,
      },
    ]);
  });

  test("a text over 255 characters is cut, the sync goes on", async () => {
    // Umlaute werden beim Normalisieren länger („ä“ → „ae“)
    const long = "ä".repeat(300);
    stubApi([
      item(20, DAY_1, 1, { ...food(SRC_IDS[3], 3, long), name_2: long }),
      item(21, DAY_1, 1, food(SRC_IDS[0], 3)),
    ]);
    await handleSync({ from: DAY_1, to: DAY_1 });
    const { rows } = await db.execute(sql`
      select mm.name, mm.subtitle from mensa_meal mm join meal m on m.id = mm.meal_id
       where m.src_id = ${String(SRC_IDS[3])} and mm.date::date = ${DAY_1}::date`);
    expect(rows).toEqual([
      { name: "ä".repeat(255), subtitle: "ä".repeat(255) },
    ]);
  });

  test("a location missing from the API removes nothing on that day", async () => {
    const plan = [
      item(30, DAY_1, 1, food(SRC_IDS[0], 3)),
      item(31, DAY_1, 2, food(SRC_IDS[1], 3)),
    ];
    stubApi(plan);
    await handleSync({ from: DAY_1, to: DAY_1 });
    const before = await servingsInRange();
    stubApi(plan, [{ id: 1, name: "Harzmensa" }]);
    const result = await handleSync({ from: DAY_1, to: DAY_1 });
    expect(result.stats).toMatchObject({ removedServings: 0, keptServings: 1 });
    expect(await servingsInRange()).toEqual(before);
  });

  test("a price change also refreshes days outside the synced range", async () => {
    stubApi([
      item(40, DAY_1, 1, food(SRC_IDS[0], 3)),
      item(41, DAY_2, 1, food(SRC_IDS[0], 3)),
    ]);
    await handleSync({ from: DAY_1, to: DAY_2 });
    stubApi([item(40, DAY_1, 1, food(SRC_IDS[0], 3.3))]);
    const result = await handleSync({ from: DAY_1, to: DAY_1 });
    expect(result.changedDates).toEqual([DAY_1, DAY_2]);
  });

  test("swapped dishes swap the ratings of a user who rated both", async () => {
    const soup = (planId: number, day: string, name: string) =>
      item(planId, day, 1, food(SRC_IDS[2], 3, name));
    stubApi([
      soup(50, DAY_1, "Sync-Test Tomatensuppe"),
      soup(51, DAY_2, "Sync-Test Linseneintopf"),
    ]);
    await handleSync({ from: DAY_1, to: DAY_2 });
    const userId = "sync-test-user-swap";
    await db.execute(sql`
      insert into "user" (id, ip_hash) values (${userId}, 'sync-test') on conflict do nothing`);
    await db.execute(sql`
      insert into meal_rating (id, meal_id, mensa_meal_id, mensa_id, serving_date, rated_name, dish_key, user_id, value)
      select 'sync-swap-' || to_char(mm.date, 'DD'), mm.meal_id, mm.id, mm.mensa_id, mm.date, mm.name, mm.dish_key, ${userId}, 4
        from mensa_meal mm join meal m on m.id = mm.meal_id
       where m.src_id = ${String(SRC_IDS[2])}`);
    try {
      stubApi([
        soup(50, DAY_1, "Sync-Test Linseneintopf"),
        soup(51, DAY_2, "Sync-Test Tomatensuppe"),
      ]);
      const result = await handleSync({ from: DAY_1, to: DAY_2 });
      expect(result.changedDishKeys).toHaveLength(2);
      const { rows } = await db.execute(sql`
        select r.rated_name = mm.name and r.dish_key = mm.dish_key as follows
          from meal_rating r join mensa_meal mm on mm.id = r.mensa_meal_id
         where r.user_id = ${userId}`);
      expect(rows).toEqual([{ follows: true }, { follows: true }]);
    } finally {
      await db.execute(sql`delete from "user" where id = ${userId}`);
    }
  });
});
