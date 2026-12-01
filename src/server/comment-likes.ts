import { and, count, eq, isNotNull, sql } from "drizzle-orm";
import { commentLike, mealRating } from "@/lib/db/schema/schema";
import { db } from "./db";

/** Anzahl der Likes einer Bewertung, als Spalte in Abfragen auf `meal_rating` */
export const likeCount = sql<number>`(select count(*) from ${commentLike} where ${commentLike.ratingId} = ${mealRating.id})::int`;

export type LikeResult =
  | { ok: true; dishKey: string; likes: number }
  | { ok: false; reason: "not-found" | "own" };

/**
 * Setzt (`liked`) oder entfernt das Like eines Nutzers an einem Kommentar.
 * Nur freigegebene Kommentare, nie der eigene. Gibt die neue Anzahl zurück.
 */
export async function setCommentLike(
  userId: string,
  ratingId: string,
  liked: boolean
): Promise<LikeResult> {
  const [rating] = await db
    .select({ dishKey: mealRating.dishKey, userId: mealRating.userId })
    .from(mealRating)
    .where(
      and(
        eq(mealRating.id, ratingId),
        eq(mealRating.commentStatus, "approved"),
        isNotNull(mealRating.comment)
      )
    )
    .limit(1);
  if (!rating) {
    return { ok: false, reason: "not-found" };
  }
  if (rating.userId === userId) {
    return { ok: false, reason: "own" };
  }

  if (liked) {
    await db
      .insert(commentLike)
      .values({ ratingId, userId })
      .onConflictDoNothing();
  } else {
    await db
      .delete(commentLike)
      .where(
        and(eq(commentLike.ratingId, ratingId), eq(commentLike.userId, userId))
      );
  }

  const [row] = await db
    .select({ likes: count() })
    .from(commentLike)
    .where(eq(commentLike.ratingId, ratingId));
  return { ok: true, dishKey: rating.dishKey, likes: row?.likes ?? 0 };
}

/**
 * Kommentare zu einem Gerichtsschlüssel, die der Nutzer geliked hat, und sein
 * eigener Kommentar (den kann er nicht liken).
 */
export async function getOwnCommentState(
  userId: string,
  dishKey: string
): Promise<{ liked: string[]; own: string | null }> {
  const [liked, [own]] = await Promise.all([
    db
      .select({ ratingId: commentLike.ratingId })
      .from(commentLike)
      .innerJoin(mealRating, eq(commentLike.ratingId, mealRating.id))
      .where(
        and(eq(commentLike.userId, userId), eq(mealRating.dishKey, dishKey))
      ),
    db
      .select({ id: mealRating.id })
      .from(mealRating)
      .where(
        and(eq(mealRating.userId, userId), eq(mealRating.dishKey, dishKey))
      )
      .limit(1),
  ]);
  return { liked: liked.map((row) => row.ratingId), own: own?.id ?? null };
}
