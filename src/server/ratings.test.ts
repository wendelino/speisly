import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import type { AstroCookies } from "astro";
import { eq, inArray, sql } from "drizzle-orm";
import { meal, mensaMeal, user } from "@/lib/db/schema/schema";
import { moderateByToken } from "./comment-notify";
import { hasConsent } from "./consent";
import { db } from "./db";
import { signModerationToken } from "./moderation-token";
import { dishKey } from "./pipeline/dish/key";
import { DATA_SOURCE_SLUG } from "./pipeline/types";
import { getMealRatingStats } from "./queries/ratings";
import { deleteUserRating, getUserRating, upsertRating } from "./ratings";

// mehrere Queries je Test; gegen eine entfernte DB reichen die 5 s von bun nicht
setDefaultTimeout(60_000);

const cookies = (value?: string) =>
  ({
    get: (name: string) =>
      name === "speisly-cookie-consent" && value !== undefined
        ? { value }
        : undefined,
  }) as unknown as AstroCookies;

describe("hasConsent", () => {
  const json = (accepted: boolean) =>
    JSON.stringify({ accepted, timestamp: "2026-10-06T10:00:00.000Z" });

  test("reads raw and URL-encoded cookie values", () => {
    expect(hasConsent(cookies(json(true)))).toBe(true);
    expect(hasConsent(cookies(encodeURIComponent(json(true))))).toBe(true);
    expect(hasConsent(cookies(json(false)))).toBe(false);
  });

  test("returns null for missing or malformed cookies", () => {
    expect(hasConsent(cookies())).toBeNull();
    expect(hasConsent(cookies("kaputt"))).toBeNull();
    expect(hasConsent(cookies(JSON.stringify({ accepted: "ja" })))).toBeNull();
  });
});

describe.skipIf(!process.env.DATABASE_URL)("ratings (integration)", () => {
  const userId = "test_user_ratings_00000000000000";
  let mealId: string;
  let mensaMealId: string;

  afterAll(async () => {
    await db.delete(user).where(eq(user.id, userId));
  });

  test("create, update, read and delete", async () => {
    const serving = (
      await db.execute(
        sql`select id, meal_id, mensa_id, date, name, subtitle, dish_key from mensa_meal order by id limit 1`
      )
    ).rows[0] as {
      id: string;
      meal_id: string;
      mensa_id: string;
      date: Date;
      name: string;
      subtitle: string;
      dish_key: string;
    };
    mealId = serving.meal_id;
    mensaMealId = serving.id;
    const key = serving.dish_key;
    const rated = {
      mensaId: serving.mensa_id,
      date: new Date(serving.date),
      name: serving.name,
      subtitle: serving.subtitle,
      dishKey: key,
    };
    const rate = (input: Parameters<typeof upsertRating>[1]) =>
      upsertRating(userId, input, rated, { locale: "tr" }).then(
        (r) => r.result
      );
    await db
      .insert(user)
      .values({ id: userId, ipHash: "test" })
      .onConflictDoNothing();

    expect(await rate({ mealId, mensaMealId, value: 3 })).toBe("created");
    expect(
      await rate({
        mealId,
        mensaMealId,
        value: 5,
        valueTaste: 4,
        comment: "gut",
      })
    ).toBe("updated");

    // unauffälliger Kommentar: sofort öffentlich (im Admin noch ungeprüft)
    const mine = await getUserRating(userId, key);
    expect(mine).toMatchObject({
      value: 5,
      value_taste: 4,
      comment: "gut",
      commentStatus: "approved",
      commentLocale: "tr",
    });

    // gleicher Kommentar behält seinen Status, ohne neue Meldung
    const kept = await upsertRating(
      userId,
      { mealId, mensaMealId, value: 4, comment: "gut" },
      rated,
      { locale: "en" }
    );
    expect(kept.heldComment).toBeNull();
    // … und die Sprache, in der er geschrieben wurde
    expect(await getUserRating(userId, key)).toMatchObject({
      commentLocale: "tr",
    });

    // Treffer im Wortfilter: zurückgehalten, Admins werden benachrichtigt
    const flagged = "Der Koch ist ein Vollidiot";
    const held = await upsertRating(
      userId,
      { mealId, mensaMealId, value: 1, comment: flagged },
      rated
    );
    expect(held.heldComment).toEqual({
      comment: flagged,
      words: ["vollidiot"],
    });
    expect(await getUserRating(userId, key)).toMatchObject({
      commentStatus: "pending",
    });

    // Freigabe aus der Benachrichtigung gilt nur für genau diesen Text
    const cache = { enabled: false } as Parameters<typeof moderateByToken>[0];
    const stale = await signModerationToken(held.ratingId, "gut", "approved");
    expect(await moderateByToken(cache, stale)).toEqual({
      ok: false,
      reason: "changed",
    });
    expect(await moderateByToken(cache, "kaputt")).toEqual({
      ok: false,
      reason: "invalid",
    });
    const reject = await signModerationToken(
      held.ratingId,
      flagged,
      "rejected"
    );
    expect(await moderateByToken(cache, reject)).toEqual({
      ok: true,
      action: "rejected",
    });
    expect(await getUserRating(userId, key)).toMatchObject({
      commentStatus: "rejected",
    });

    // geänderter, unauffälliger Text ist wieder öffentlich
    const fixed = await upsertRating(
      userId,
      { mealId, mensaMealId, value: 2, comment: "Leider kalt" },
      rated
    );
    expect(fixed.heldComment).toBeNull();
    expect(await getUserRating(userId, key)).toMatchObject({
      commentStatus: "approved",
    });
    await rate({
      mealId,
      mensaMealId,
      value: 4,
      comment: "  ",
    });
    expect(await getUserRating(userId, key)).toMatchObject({
      comment: null,
      commentStatus: null,
    });

    expect(await deleteUserRating(userId, { dishKey: key })).toBe(key);
    expect(await getUserRating(userId, key)).toBeNull();
    expect(await deleteUserRating(userId, { dishKey: key })).toBeNull();
  });
});

describe.skipIf(!process.env.DATABASE_URL)(
  "ratings by dish key (integration)",
  () => {
    const userId = "test_user_dishkey_0000000000000";
    const mealIds = [
      "test_meal_dishkey_a000000000000",
      "test_meal_dishkey_b000000000000",
    ];
    const day = (n: number) => new Date(Date.UTC(2099, 0, n));
    // Tagessuppe: dieselbe Suppe unter zwei Quell-IDs, eine andere unter der ersten
    const servings = [
      {
        id: "test_mm_dishkey_1000000000000000",
        mealId: mealIds[0],
        date: day(1),
        subtitle: "Zucchini-Creme-Suppe",
      },
      {
        id: "test_mm_dishkey_2000000000000000",
        mealId: mealIds[1],
        date: day(2),
        subtitle: "Zucchini-Cremesuppe",
      },
      {
        id: "test_mm_dishkey_3000000000000000",
        mealId: mealIds[0],
        date: day(3),
        subtitle: "Linsensuppe",
      },
    ].map((s) => ({
      ...s,
      name: "Tagessuppe",
      dishKey: dishKey({
        mealId: s.mealId,
        name: "Tagessuppe",
        subtitle: s.subtitle,
      }),
    }));
    let mensaId: string;

    const rate = (s: (typeof servings)[number], value: number) =>
      upsertRating(
        userId,
        { mealId: s.mealId, mensaMealId: s.id, value },
        {
          mensaId,
          date: s.date,
          name: s.name,
          subtitle: s.subtitle,
          dishKey: s.dishKey,
        }
      );

    afterAll(async () => {
      await db.delete(user).where(eq(user.id, userId));
      await db.delete(meal).where(inArray(meal.id, mealIds));
    });

    test("the same soup under two source ids shares one rating, another soup does not", async () => {
      mensaId = (
        (await db.execute(sql`select id from mensa order by id limit 1`))
          .rows[0] as { id: string }
      ).id;
      await db.delete(meal).where(inArray(meal.id, mealIds));
      await db.insert(meal).values(
        mealIds.map((id, i) => ({
          id,
          srcId: `test-dishkey-${i}`,
          dataSourceSlug: DATA_SOURCE_SLUG,
          name: "Tagessuppe",
          priceStud: 110,
          priceWork: 200,
          priceGuest: 270,
        }))
      );
      await db
        .insert(mensaMeal)
        .values(servings.map((s) => ({ ...s, mensaId })));
      await db
        .insert(user)
        .values({ id: userId, ipHash: "test" })
        .onConflictDoNothing();

      // Schreibweise egal: beide Zucchini-Suppen haben denselben Schlüssel
      expect(servings[0].dishKey).toBe(servings[1].dishKey);
      expect(servings[0].dishKey).not.toBe(servings[2].dishKey);

      expect((await rate(servings[0], 2)).result).toBe("created");
      // dieselbe Suppe unter der anderen ID: dieselbe Bewertung, zieht um
      expect((await rate(servings[1], 4)).result).toBe("updated");
      // andere Suppe unter der ersten ID: eigene Bewertung
      expect((await rate(servings[2], 5)).result).toBe("created");

      expect(await getUserRating(userId, servings[0].dishKey)).toMatchObject({
        value: 4,
      });
      const rows = (
        await db.execute(sql`
        select meal_id, mensa_meal_id, rated_subtitle, value from meal_rating
         where user_id = ${userId} order by value`)
      ).rows;
      expect(rows).toEqual([
        {
          meal_id: mealIds[1],
          mensa_meal_id: servings[1].id,
          rated_subtitle: "Zucchini-Cremesuppe",
          value: 4,
        },
        {
          meal_id: mealIds[0],
          mensa_meal_id: servings[2].id,
          rated_subtitle: "Linsensuppe",
          value: 5,
        },
      ]);
      expect((await getMealRatingStats(servings[0].dishKey)).ratingCount).toBe(
        1
      );
      expect(
        (await getMealRatingStats(servings[2].dishKey)).avgRating.value
      ).toBe(5);
    });
  }
);
