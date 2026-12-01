/**
 * Integration: Zuordnungen im Admin korrigieren. Legt ein eigenes Gericht mit
 * zwei Schreibweisen an (je ein Schlüssel, wie vor dish_text) und räumt danach
 * auf.
 */
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  setDefaultTimeout,
  test,
} from "bun:test";
import { eq, inArray, sql } from "drizzle-orm";
import {
  dishKeyAlias,
  dishText,
  meal,
  mealRating,
  mensa,
  mensaMeal,
  pushSubscription,
  user,
} from "@/lib/db/schema/schema";
import { db } from "../../db";
import { getFavoriteMeals } from "../../queries/favorites";
import { DATA_SOURCE_SLUG } from "../types";
import {
  findMergeSuggestions,
  mergeDishKeys,
  resolveAliases,
  splitDishText,
} from "./curate";
import { newDishKey } from "./key";
import { dishTextOf } from "./text";

// mehrere Queries je Test; gegen eine entfernte DB reichen die 5 s von bun nicht
setDefaultTimeout(60_000);

const hasDb = Boolean(process.env.DATABASE_URL);
const MEAL = "curate-test-meal";
const USERS = ["curate-test-u1", "curate-test-u2"];
const PUSH = "curate-test-push";
const TYPO = dishTextOf({
  mealId: MEAL,
  name: "Qiunoa-Frikadelle",
  subtitle: "",
});
const RIGHT = dishTextOf({
  mealId: MEAL,
  name: "Quinoa-Frikadelle",
  subtitle: "",
});
const TYPO_KEY = newDishKey(TYPO);
const RIGHT_KEY = newDishKey(RIGHT);

async function cleanup() {
  await db.delete(pushSubscription).where(eq(pushSubscription.id, PUSH));
  await db.delete(user).where(inArray(user.id, USERS));
  await db.delete(meal).where(eq(meal.id, MEAL));
  await db.delete(dishText).where(eq(dishText.scope, `meal:${MEAL}`));
  await db
    .delete(dishKeyAlias)
    .where(inArray(dishKeyAlias.fromKey, [TYPO_KEY, RIGHT_KEY]));
}

const keysOf = async () =>
  (
    await db
      .select({ id: mensaMeal.id, key: mensaMeal.dishKey })
      .from(mensaMeal)
      .where(eq(mensaMeal.mealId, MEAL))
      .orderBy(mensaMeal.id)
  ).map((row) => row.key);
const ratingKeys = async () =>
  (
    await db
      .select({ key: mealRating.dishKey })
      .from(mealRating)
      .where(eq(mealRating.mealId, MEAL))
      .orderBy(mealRating.id)
  ).map((row) => row.key);

describe.skipIf(!hasDb)("curate dish keys (integration)", () => {
  beforeAll(async () => {
    await cleanup();
    const [anyMensa] = await db.select({ id: mensa.id }).from(mensa).limit(1);
    await db.insert(meal).values({
      id: MEAL,
      srcId: "curate-test",
      dataSourceSlug: DATA_SOURCE_SLUG,
      name: "Quinoa-Frikadelle",
      priceStud: 300,
      priceWork: 450,
      priceGuest: 600,
    });
    const day = (d: number) => new Date(Date.UTC(2031, 0, d));
    const servings = [
      { id: "curate-s1", date: day(6), text: TYPO, name: "Qiunoa-Frikadelle" },
      { id: "curate-s2", date: day(7), text: RIGHT, name: "Quinoa-Frikadelle" },
    ];
    await db.insert(mensaMeal).values(
      servings.map((s) => ({
        id: s.id,
        mensaId: anyMensa.id,
        mealId: MEAL,
        date: s.date,
        name: s.name,
        dishKey: newDishKey(s.text),
      }))
    );
    await db.insert(dishText).values([
      { ...TYPO, dishKey: TYPO_KEY, source: "bestand", createdAt: day(6) },
      { ...RIGHT, dishKey: RIGHT_KEY, source: "bestand", createdAt: day(7) },
    ]);
    await db
      .insert(user)
      .values(USERS.map((id) => ({ id, ipHash: "curate-test" })));
    // u1 hat beide Schreibweisen bewertet, u2 nur die richtige
    await db.insert(mealRating).values([
      ...servings.map((s, i) => ({
        id: `curate-r1-${i}`,
        mealId: MEAL,
        mensaMealId: s.id,
        mensaId: anyMensa.id,
        servingDate: s.date,
        ratedName: s.name,
        dishKey: newDishKey(s.text),
        userId: USERS[0],
        value: 4,
      })),
      {
        id: "curate-r2",
        mealId: MEAL,
        mensaMealId: "curate-s2",
        mensaId: anyMensa.id,
        servingDate: day(7),
        ratedName: "Quinoa-Frikadelle",
        dishKey: RIGHT_KEY,
        userId: USERS[1],
        value: 5,
      },
    ]);
    await db.insert(pushSubscription).values({
      id: PUSH,
      endpoint: "https://fcm.googleapis.com/curate-test",
      p256dh: "k",
      auth: "a",
      favorites: [RIGHT_KEY, "other", TYPO_KEY],
    });
  });
  afterAll(cleanup);

  test("suggests the typo pair, the newer text joins the older", async () => {
    const suggestion = (await findMergeSuggestions(1000)).find(
      (s) => s.scope === `meal:${MEAL}`
    );
    expect(suggestion).toMatchObject({
      from: { key: RIGHT_KEY, label: "Quinoa-Frikadelle" },
      to: { key: TYPO_KEY, label: "Qiunoa-Frikadelle" },
    });
  });

  test("merge moves texts, servings, ratings and push favorites", async () => {
    const outcome = await mergeDishKeys(RIGHT_KEY, TYPO_KEY);
    expect(outcome).toEqual({
      changedDates: ["2031-01-07"],
      changedMealIds: [MEAL],
      changedDishKeys: [RIGHT_KEY, TYPO_KEY].sort(),
    });
    expect(await keysOf()).toEqual([TYPO_KEY, TYPO_KEY]);
    // u1 hatte schon eine am Ziel: die zweite behält ihren Schlüssel
    expect(await ratingKeys()).toEqual([TYPO_KEY, RIGHT_KEY, TYPO_KEY]);
    const [sub] = await db
      .select({ favorites: pushSubscription.favorites })
      .from(pushSubscription)
      .where(eq(pushSubscription.id, PUSH));
    expect(sub.favorites).toEqual([TYPO_KEY, "other"]);
    expect([...(await resolveAliases([RIGHT_KEY]))]).toEqual([
      [RIGHT_KEY, TYPO_KEY],
    ]);
    // Favoriten im Browser: der alte Schlüssel wird umgeleitet
    const [favorite] = await getFavoriteMeals([RIGHT_KEY], "2031-01-01");
    expect(favorite).toMatchObject({
      key: TYPO_KEY,
      requestedKey: RIGHT_KEY,
      next: { date: "2031-01-06" },
    });
    expect(await mergeDishKeys(RIGHT_KEY, TYPO_KEY)).toBe("not-found");
  });

  test("split gives the text its own key back", async () => {
    expect(await splitDishText(TYPO.scope, TYPO.text)).toBe("own-key");
    const outcome = await splitDishText(RIGHT.scope, RIGHT.text);
    expect(outcome).toMatchObject({
      changedDishKeys: [RIGHT_KEY, TYPO_KEY].sort(),
    });
    expect(await keysOf()).toEqual([TYPO_KEY, RIGHT_KEY]);
    // u2 zieht mit; u1s Bewertung am Ziel bleibt (u1 hat dort schon eine)
    expect(await ratingKeys()).toEqual([TYPO_KEY, RIGHT_KEY, RIGHT_KEY]);
    expect((await resolveAliases([RIGHT_KEY])).size).toBe(0);
    const [row] = (
      await db.execute(
        sql`select source from dish_text where scope = ${RIGHT.scope} and text = ${RIGHT.text}`
      )
    ).rows;
    expect(row).toEqual({ source: "admin" });
  });
});
