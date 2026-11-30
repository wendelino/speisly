import type { APIContext } from "astro";
import { eq, sql } from "drizzle-orm";
import { meal, mealRating } from "@/lib/db/schema/schema";
import { REPORT_REASONS, type ReportReason } from "@/lib/report-reasons";
import { notifyAdmins } from "./admin-notify";
import { invalidateTags } from "./cache";
import { TAG } from "./cache-tags";
import { db } from "./db";
import { logError } from "./log";
import {
  commentHash,
  type ModerationAction,
  signModerationToken,
  verifyModerationToken,
} from "./moderation-token";
import { type CommentStatus, setCommentStatus } from "./queries/admin";

/**
 * Kommentare, die der Wortfilter zurückhält (src/server/comment-filter.ts):
 * Admins bekommen sofort eine Benachrichtigung (Telegram + Push) mit
 * „Freigeben“/„Ablehnen“, die der Service Worker per POST /api/moderate
 * ausführt. Unauffällige Kommentare sind sofort öffentlich und melden nichts.
 * Gemeldete Kommentare (src/server/comment-report.ts) melden sich genauso.
 */

const PREVIEW_LENGTH = 160;

/** Fire-and-forget nach dem Speichern einer Bewertung */
export function notifyHeldComment(input: {
  ratingId: string;
  mealId: string;
  comment: string;
  stars: number;
  /** Treffer im Wortfilter */
  words: string[];
}): void {
  const { words, ...rest } = input;
  send({
    ...rest,
    heading: "Kommentar prüfen",
    detail: `Wortfilter: ${words.join(", ")}`,
  }).catch((error: unknown) => {
    logError({
      message: "Comment notification failed",
      ctx: { ratingId: input.ratingId, error },
      source: "ratings",
      notify: false,
    });
  });
}

/** Fire-and-forget nach einer Meldung (src/server/comment-report.ts) */
export function notifyReportedComment(input: {
  ratingId: string;
  mealId: string;
  comment: string;
  stars: number;
  reason: ReportReason;
  note: string | null;
}): void {
  const { reason, note, ...rest } = input;
  send({
    ...rest,
    heading: "Kommentar gemeldet",
    detail: `Grund: ${REPORT_REASONS[reason]}${note ? `\n„${preview(note)}“` : ""}`,
  }).catch((error: unknown) => {
    logError({
      message: "Report notification failed",
      ctx: { ratingId: input.ratingId, error },
      source: "ratings",
      notify: false,
    });
  });
}

function preview(text: string): string {
  return text.length > PREVIEW_LENGTH
    ? `${text.slice(0, PREVIEW_LENGTH - 1)}…`
    : text;
}

async function send({
  ratingId,
  mealId,
  comment,
  stars,
  heading,
  detail,
}: {
  ratingId: string;
  mealId: string;
  comment: string;
  stars: number;
  heading: string;
  detail: string;
}): Promise<void> {
  // Text der bewerteten Ausgabe, sonst der des Gerichts
  const [row] = await db
    .select({
      name: sql<string>`coalesce(${mealRating.ratedName}, ${meal.name})`,
    })
    .from(meal)
    .leftJoin(mealRating, eq(mealRating.id, ratingId))
    .where(eq(meal.id, mealId))
    .limit(1);
  const [approve, reject] = await Promise.all([
    signModerationToken(ratingId, comment, "approved"),
    signModerationToken(ratingId, comment, "rejected"),
  ]);
  await notifyAdmins({
    title: `${heading}${row ? `: „${row.name}“` : ""} (${stars}★)`,
    body: `${preview(comment)}\n${detail}`,
    url: "/admin/comments",
    tag: `comment-${ratingId}`,
    actions: [
      { action: "approved", title: "Freigeben", token: approve },
      { action: "rejected", title: "Ablehnen", token: reject },
    ],
  });
}

/** Status setzen und die Detailseite des Gerichts neu rendern lassen */
export async function moderateComment(
  cache: APIContext["cache"],
  ratingId: string,
  status: CommentStatus
): Promise<boolean> {
  const dishKey = await setCommentStatus(ratingId, status);
  // Detailseite zeigt freigegebene Kommentare (das OG-Bild nicht)
  if (dishKey) {
    await invalidateTags(cache, [TAG.comments(dishKey)], { settle: true });
  }
  return dishKey !== null;
}

export type ModerateByTokenResult =
  | { ok: true; action: ModerationAction }
  | { ok: false; reason: "invalid" | "changed" | "gone" };

/** Aktion aus der Benachrichtigung: nur, solange der Text derselbe ist */
export async function moderateByToken(
  cache: APIContext["cache"],
  token: string
): Promise<ModerateByTokenResult> {
  const claim = await verifyModerationToken(token);
  if (!claim) {
    return { ok: false, reason: "invalid" };
  }
  const [row] = await db
    .select({ comment: mealRating.comment })
    .from(mealRating)
    .where(eq(mealRating.id, claim.ratingId))
    .limit(1);
  if (!row?.comment) {
    return { ok: false, reason: "gone" };
  }
  if (commentHash(row.comment) !== claim.hash) {
    return { ok: false, reason: "changed" };
  }
  const updated = await moderateComment(cache, claim.ratingId, claim.action);
  return updated
    ? { ok: true, action: claim.action }
    : { ok: false, reason: "gone" };
}
