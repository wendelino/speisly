import { describe, expect, test } from "bun:test";
import {
  dayPolicy,
  homePolicy,
  mealPolicy,
  ogPolicy,
  tagsForSync,
  untilMidnight,
  withRatingTags,
} from "./cache-policy";

// 2026-10-06 12:00 Berlin (CEST) = 10:00 UTC → 12 h bis Mitternacht
const noon = new Date("2026-10-06T10:00:00Z");
// 23:30 Berlin → 30 min bis Mitternacht
const lateEvening = new Date("2026-10-06T21:30:00Z");
const today = "2026-10-06";

describe("untilMidnight", () => {
  test("keeps rules that end before midnight", () => {
    expect(untilMidnight({ maxAge: 3600, swr: 600, tags: [] }, noon)).toEqual({
      maxAge: 3600,
      swr: 600,
      tags: [],
    });
  });

  test("caps maxAge and drops swr crossing midnight", () => {
    expect(
      untilMidnight({ maxAge: 6 * 3600, swr: 3600, tags: [] }, lateEvening)
    ).toEqual({ maxAge: 1800, tags: [] });
    // swr nur so weit, wie bis Mitternacht Platz ist
    expect(
      untilMidnight({ maxAge: 1200, swr: 3600, tags: [] }, lateEvening)
    ).toEqual({ maxAge: 1200, swr: 600, tags: [] });
  });
});

describe("page policies", () => {
  test("home expires at midnight", () => {
    expect(homePolicy(today, noon)).toEqual({
      maxAge: 12 * 3600,
      tags: ["meals", "home", "day:2026-10-06"],
    });
  });

  test("past days: long-lived but never past midnight", () => {
    expect(dayPolicy("2026-09-01", today, noon)).toEqual({
      maxAge: 12 * 3600,
      tags: ["day:2026-09-01"],
    });
  });

  test("today and future: 6h + 1h swr, capped at midnight", () => {
    expect(dayPolicy("2026-10-08", today, noon)).toEqual({
      maxAge: 6 * 3600,
      swr: 3600,
      tags: ["meals", "day:2026-10-08"],
    });
    expect(dayPolicy(today, today, lateEvening)).toEqual({
      maxAge: 1800,
      tags: ["meals", "day:2026-10-06"],
    });
  });

  test("meal page is tagged for sync, ratings by dish key", () => {
    expect(mealPolicy("m1", "k1").tags).toEqual([
      "meal:m1",
      "ratings:k1",
      "comments:k1",
    ]);
  });

  test("OG image: long-lived, no SWR, not tagged with comments", () => {
    expect(ogPolicy("m1", "k1")).toEqual({
      maxAge: 30 * 24 * 3600,
      tags: ["meal:m1", "ratings:k1"],
    });
  });

  test("tags for a sync result", () => {
    expect(
      tagsForSync({ changedDates: ["2026-10-07"], changedMealIds: ["m1"] })
    ).toEqual(["day:2026-10-07", "meal:m1", "meal-stats:m1"]);
  });

  test("ratings moved by the sync invalidate their dish keys", () => {
    expect(
      tagsForSync({
        changedDates: [],
        changedMealIds: [],
        changedDishKeys: ["k1", "k2"],
      })
    ).toEqual(["ratings:k1", "comments:k1", "ratings:k2", "comments:k2"]);
  });

  test("plan pages carry the rating tag of every dish key shown", () => {
    const groups = [
      { meals: [{ dishKey: "m1" }, { dishKey: "m2" }] },
      // dasselbe Gericht in zwei Mensen: ein Tag
      { meals: [{ dishKey: "m1" }, { dishKey: "m3" }] },
    ];
    const policy = withRatingTags(
      homePolicy("2026-10-06", new Date("2026-10-06T08:00:00Z")),
      groups
    );
    expect(policy.tags).toEqual([
      "meals",
      "home",
      "day:2026-10-06",
      "ratings:m1",
      "ratings:m2",
      "ratings:m3",
    ]);
  });
});
