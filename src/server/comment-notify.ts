import type { APIContext } from "astro";
import { eq } from "drizzle-orm";
import { mealRating } from "@/lib/db/schema/schema";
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

type CommentNotice = { ratingId: string; comment: string; stars: number };

/** Fire-and-forget nach dem Speichern einer Bewertung */
export function notifyHeldComment({
  words,
  ...notice
}: CommentNotice & {
  /** Treffer im Wortfilter; leer: gemeldeten Text geändert */
  words: string[];
}): void {
  notifyComment(
    notice,
    "Kommentar prüfen",
    words.length > 0
      ? `Wortfilter: ${words.join(", ")}`
      : "Nach einer Meldung geändert"
  );
}

/** Fire-and-forget nach einer Meldung (src/server/comment-report.ts) */
export function notifyReportedComment({
  reason,
  note,
  ...notice
}: CommentNotice & { reason: ReportReason; note: string | null }): void {
  notifyComment(
    notice,
    "Kommentar gemeldet",
    `Grund: ${REPORT_REASONS[reason]}${note ? `\n„${preview(note)}“` : ""}`
  );
}

function preview(text: string): string {
  return text.length > PREVIEW_LENGTH
    ? `${text.slice(0, PREVIEW_LENGTH - 1)}…`
    : text;
}

function notifyComment(
  notice: CommentNotice,
  heading: string,
  detail: string
): void {
  send(notice, heading, detail).catch((error: unknown) => {
    logError({
      message: "Comment notification failed",
      ctx: { ratingId: notice.ratingId, heading, error },
      source: "ratings",
      notify: false,
    });
  });
}

async function send(
  { ratingId, comment, stars }: CommentNotice,
  heading: string,
  detail: string
): Promise<void> {
  // Text der bewerteten Ausgabe
  const [row] = await db
    .select({ name: mealRating.ratedName })
    .from(mealRating)
    .where(eq(mealRating.id, ratingId))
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

/**
 * Status setzen und die Detailseite des Gerichts neu rendern lassen. `false`:
 * Kommentar gibt es nicht mehr oder sein Text ist inzwischen ein anderer.
 */
export async function moderateComment(
  cache: APIContext["cache"],
  ratingId: string,
  status: CommentStatus,
  /** `commentHash` des Texts, über den entschieden wurde */
  hash: string
): Promise<boolean> {
  const dishKey = await setCommentStatus(ratingId, status, hash);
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
  const updated = await moderateComment(
    cache,
    claim.ratingId,
    claim.action,
    claim.hash
  );
  return updated
    ? { ok: true, action: claim.action }
    : { ok: false, reason: "gone" };
}
