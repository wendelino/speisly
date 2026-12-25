import {
  afterAll,
  describe,
  expect,
  mock,
  setDefaultTimeout,
  test,
} from "bun:test";
import type { APIContext } from "astro";
import { and, eq, isNull, sql } from "drizzle-orm";
import { commentReport, mealRating, user } from "@/lib/db/schema/schema";
import { db } from "./db";

// mehrere Queries je Test; gegen eine entfernte DB reichen die 5 s von bun nicht
setDefaultTimeout(60_000);

// keine echten Benachrichtigungen (Telegram/Push)
const notified: unknown[] = [];
mock.module("./comment-notify", () => ({
  notifyReportedComment: (input: unknown) => notified.push(input),
}));

const { commentHash } = await import("./moderation-token");
const { upsertRating } = await import("./ratings");
const { reportComment } = await import("./comment-report");
const { listReportedComments, setCommentStatus } = await import(
  "./queries/admin"
);

const invalidated: string[][] = [];
const cache = {
  enabled: true,
  invalidate: (options: { tags?: string[] }) => {
    invalidated.push(options.tags ?? []);
    return Promise.resolve();
  },
} as unknown as APIContext["cache"];

describe.skipIf(!process.env.DATABASE_URL)(
  "comment reports (integration)",
  () => {
    const userId = "test_user_reports_0000000000000";
    const ratingId = "test_rating_reports_00000000000";

    afterAll(async () => {
      await db.delete(user).where(eq(user.id, userId));
    });

    test("report hides, decision resolves, new report hides again", async () => {
      const serving = (
        await db.execute(
          sql`select id, meal_id, mensa_id, date, name, dish_key from mensa_meal order by id limit 1`
        )
      ).rows[0] as {
        id: string;
        meal_id: string;
        mensa_id: string;
        date: Date;
        name: string;
        dish_key: string;
      };
      await db
        .insert(user)
        .values({ id: userId, ipHash: "" })
        .onConflictDoNothing();
      await db.insert(mealRating).values({
        id: ratingId,
        mealId: serving.meal_id,
        mensaId: serving.mensa_id,
        servingDate: new Date(serving.date),
        ratedName: serving.name,
        dishKey: serving.dish_key,
        userId,
        value: 1,
        comment: "fieser Kommentar",
        commentStatus: "approved",
        commentModeratedAt: new Date(),
      });
      const status = async () =>
        (
          await db
            .select({
              status: mealRating.commentStatus,
              at: mealRating.commentModeratedAt,
            })
            .from(mealRating)
            .where(eq(mealRating.id, ratingId))
        )[0];
      const open = async () =>
        (
          await db
            .select({ id: commentReport.id })
            .from(commentReport)
            .where(
              and(
                eq(commentReport.ratingId, ratingId),
                isNull(commentReport.resolvedAt)
              )
            )
        ).length;

      // auch ein schon geprüfter Kommentar ist nach einer Meldung ausgeblendet
      expect(
        await reportComment(cache, {
          ratingId,
          reason: "hate",
          note: "  beleidigend  ",
          locale: "uk",
        })
      ).toBe(true);
      expect(await status()).toEqual({ status: "pending", at: null });
      expect(invalidated.at(-1)).toEqual([`comments:${serving.dish_key}`]);
      expect(notified).toHaveLength(1);
      expect(notified[0]).toMatchObject({
        reason: "hate",
        note: "beleidigend",
      });

      // zweite Meldung zum schon ausgeblendeten Kommentar: gespeichert, gemeldet
      await reportComment(cache, { ratingId, reason: "spam" });
      expect(await open()).toBe(2);
      const listed = (await listReportedComments()).find(
        (r) => r.id === ratingId
      );
      expect(listed?.reports).toBe(2);
      expect([...(listed?.reasons ?? [])].sort()).toEqual(["hate", "spam"]);
      expect(listed?.notes).toEqual([{ note: "beleidigend", locale: "uk" }]);

      // Text ändern umgeht die Prüfung nicht, auch nicht über „leeren“
      const edit = (comment: string) =>
        upsertRating(
          userId,
          {
            mealId: serving.meal_id,
            mensaMealId: serving.id,
            value: 1,
            comment,
          },
          {
            mensaId: serving.mensa_id,
            date: new Date(serving.date),
            name: serving.name,
            subtitle: "",
            dishKey: serving.dish_key,
          }
        );
      expect((await edit("fieser Kommentar.")).heldComment).toEqual({
        comment: "fieser Kommentar.",
        words: [],
      });
      expect((await status())?.status).toBe("pending");
      await edit("");
      expect(
        (await listReportedComments()).some((r) => r.id === ratingId)
      ).toBe(false);
      await edit("fieser Kommentar");
      expect((await status())?.status).toBe("pending");

      // Entscheidung gilt nur für den Text, den der Admin gesehen hat
      expect(
        await setCommentStatus(ratingId, "approved", commentHash("anderer"))
      ).toBeNull();
      expect((await status())?.status).toBe("pending");

      // „Zurückhalten“ entscheidet nichts, Freigeben erledigt alle Meldungen
      await setCommentStatus(ratingId, "pending");
      expect(await open()).toBe(2);
      await setCommentStatus(ratingId, "approved");
      expect(await open()).toBe(0);
      expect((await status())?.status).toBe("approved");

      // erneut gemeldet: wieder ausgeblendet
      await reportComment(cache, { ratingId, reason: "other" });
      expect((await status())?.status).toBe("pending");
      await setCommentStatus(ratingId, "rejected");
      expect(await open()).toBe(0);

      // abgelehnt: nicht öffentlich, Meldung wird nicht mehr gespeichert
      expect(await reportComment(cache, { ratingId, reason: "spam" })).toBe(
        true
      );
      expect(await open()).toBe(0);
      expect(
        await reportComment(cache, {
          ratingId: "gibt-es-nicht",
          reason: "spam",
        })
      ).toBe(false);
    });
  }
);
