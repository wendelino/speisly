import type { APIContext } from "astro";
import { eq, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import { commentReport, mealRating } from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import type { ReportReason } from "@/lib/report-reasons";
import { invalidateTags } from "./cache";
import { TAG } from "./cache-tags";
import { notifyReportedComment } from "./comment-notify";
import { db } from "./db";

/**
 * Meldeverfahren für Kommentare (Art. 16 DSA): Jede Meldung wird gespeichert,
 * der Kommentar ist sofort ausgeblendet (Status `pending` wie ein vom
 * Wortfilter zurückgehaltener), und die Admins bekommen eine Benachrichtigung
 * mit „Freigeben“/„Ablehnen“. Die Entscheidung im Admin bzw. aus der
 * Benachrichtigung erledigt alle offenen Meldungen (setCommentStatus in
 * queries/admin.ts).
 *
 * Melden geht ohne Cookie-Consent und ohne Nutzerbezug; vor Missbrauch
 * schützt das Rate-Limit `report` (je IP-Hash). Wird ein freigegebener
 * Kommentar erneut gemeldet, ist er wieder ausgeblendet, bis ein Admin
 * entscheidet.
 */

export type ReportResult =
  | { ok: true; mealId: string; dishKey: string; hidden: boolean }
  | { ok: false; reason: "not-found" };

export async function reportComment(
  cache: APIContext["cache"],
  input: {
    ratingId: string;
    reason: ReportReason;
    note?: string;
    /** Sprache der Seite beim Melden (Kontext für die Begründung) */
    locale?: Locale;
  }
): Promise<ReportResult> {
  const [rating] = await db
    .select({
      mealId: mealRating.mealId,
      dishKey: mealRating.dishKey,
      comment: mealRating.comment,
      status: mealRating.commentStatus,
      stars: mealRating.value,
    })
    .from(mealRating)
    .where(eq(mealRating.id, input.ratingId))
    .limit(1);
  // Abgelehnte Kommentare sind ohnehin nicht öffentlich
  if (!rating?.comment || rating.status === null) {
    return { ok: false, reason: "not-found" };
  }
  if (rating.status === "rejected") {
    return {
      ok: true,
      mealId: rating.mealId,
      dishKey: rating.dishKey,
      hidden: true,
    };
  }

  const note = input.note?.trim() || null;
  await db.transaction(async (tx) => {
    await tx.insert(commentReport).values({
      id: genId(),
      ratingId: input.ratingId,
      reason: input.reason,
      note,
      locale: input.locale ?? null,
    });
    if (rating.status === "approved") {
      await tx
        .update(mealRating)
        .set({
          commentStatus: "pending",
          commentModeratedAt: null,
          // updatedAt soll den Zeitpunkt der Bewertung behalten
          updatedAt: sql`${mealRating.updatedAt}`,
        })
        .where(eq(mealRating.id, input.ratingId));
    }
  });
  if (rating.status === "approved") {
    await invalidateTags(cache, [TAG.comments(rating.dishKey)], {
      settle: true,
    });
  }

  notifyReportedComment({
    ratingId: input.ratingId,
    mealId: rating.mealId,
    comment: rating.comment,
    stars: rating.stars,
    reason: input.reason,
    note,
  });
  return {
    ok: true,
    mealId: rating.mealId,
    dishKey: rating.dishKey,
    hidden: true,
  };
}
