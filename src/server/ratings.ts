import { and, eq, isNull, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import {
  commentLike,
  commentReport,
  mealRating,
  mensaMeal,
} from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import { findFlaggedWords } from "./comment-filter";
import { db } from "./db";

export type RatingInput = {
  mealId: string;
  mensaMealId: string;
  value: number;
  valuePrice?: number;
  valueQuantity?: number;
  valueTaste?: number;
  comment?: string;
};

/**
 * Die Bewertung eines Nutzers zu einem Gerichtsschlüssel (eindeutig per
 * Index; src/server/pipeline/dish/key.ts)
 */
const byUser = (userId: string, dishKey: string) =>
  and(eq(mealRating.dishKey, dishKey), eq(mealRating.userId, userId));

export async function getUserRating(userId: string, dishKey: string) {
  const [existing] = await db
    .select({
      id: mealRating.id,
      value: mealRating.value,
      value_price: mealRating.value_price,
      value_quantity: mealRating.value_quantity,
      value_taste: mealRating.value_taste,
      comment: mealRating.comment,
      commentStatus: mealRating.commentStatus,
      commentLocale: mealRating.commentLocale,
      updatedAt: mealRating.updatedAt,
    })
    .from(mealRating)
    .where(byUser(userId, dishKey))
    .limit(1);
  return existing ?? null;
}

/**
 * Mensa, Tag, Text und Gerichtsschlüssel der bewerteten Ausgabe (bleiben,
 * auch wenn sie entfernt wird)
 */
export type RatedServing = {
  mensaId: string;
  date: Date;
  name: string;
  subtitle: string;
  dishKey: string;
};

/**
 * Die Ausgabe, sofern sie zum Gericht gehört. Text und Schlüssel der
 * Bewertung kommen so aus der DB, nie vom Client.
 */
export async function findRatableServing(
  mealId: string,
  mensaMealId: string
): Promise<RatedServing | null> {
  const [serving] = await db
    .select({
      mensaId: mensaMeal.mensaId,
      date: mensaMeal.date,
      name: mensaMeal.name,
      subtitle: mensaMeal.subtitle,
      dishKey: mensaMeal.dishKey,
    })
    .from(mensaMeal)
    .where(and(eq(mensaMeal.id, mensaMealId), eq(mensaMeal.mealId, mealId)))
    .limit(1);
  return serving ?? null;
}

export type UpsertRatingResult = {
  result: "created" | "updated";
  ratingId: string;
  /**
   * Neuer bzw. geänderter Kommentar, der zurückgehalten wird (Wortfilter
   * oder offene Meldung): die Admins werden benachrichtigt
   * (actions/index.ts). Sonst `null`.
   */
  heldComment: { comment: string; words: string[] } | null;
};

/**
 * Status eines neuen oder geänderten Kommentars: ohne Treffer im Wortfilter
 * sofort öffentlich (`approved`), mit Treffer zurückgehalten (`pending`).
 * `comment_moderated_at` bleibt in beiden Fällen leer: Im Admin
 * (/admin/comments) steht er als „ungeprüft“, bis ihn jemand bestätigt.
 */
function statusFor(comment: string | null) {
  if (!comment) {
    return { status: null, words: [] };
  }
  const words = findFlaggedWords(comment);
  return {
    status: words.length > 0 ? ("pending" as const) : ("approved" as const),
    words,
  };
}

/**
 * Legt eine Bewertung an oder aktualisiert sie (eine Query über den
 * Unique-Index Nutzer + Gerichtsschlüssel). Bewertet der Nutzer denselben
 * Schlüssel an einer anderen Ausgabe (dieselbe Suppe an einem anderen Tag),
 * zieht die Bewertung dorthin um. Gibt zurück, was passiert ist.
 *
 * `locale`: Sprache der Seite; gespeichert mit einem neuen oder geänderten
 * Kommentar (Kontext für die Moderation), ein unveränderter behält seine.
 *
 * `previous`: bisherige Bewertung, falls der Aufrufer sie schon gelesen hat
 * (`null`: keine); sonst wird sie hier gelesen, wenn ein Kommentar kommt.
 */
export async function upsertRating(
  userId: string,
  input: RatingInput,
  serving: RatedServing,
  {
    locale = null,
    previous,
  }: {
    locale?: Locale | null;
    previous?: { comment: string | null } | null;
  } = {}
): Promise<UpsertRatingResult> {
  const values = {
    value: input.value,
    value_price: input.valuePrice ?? null,
    value_quantity: input.valueQuantity ?? null,
    value_taste: input.valueTaste ?? null,
  };
  // Leere Kommentare zählen als kein Kommentar
  const comment =
    input.comment === undefined ? undefined : input.comment.trim() || null;
  const { status: commentStatus, words } = statusFor(comment ?? null);
  // vorheriger Text: entscheidet über Likes und Benachrichtigung
  const [before] =
    comment === undefined || previous !== undefined
      ? [previous]
      : await db
          .select({ comment: mealRating.comment })
          .from(mealRating)
          .where(byUser(userId, serving.dishKey))
          .limit(1);
  // Gemeldet und noch nicht entschieden: Ein neuer Text darf das nicht
  // umgehen und wartet auf Prüfung (src/server/comment-report.ts)
  const reported = sql`exists (${db
    .select({ id: commentReport.id })
    .from(commentReport)
    .where(
      and(
        eq(commentReport.ratingId, mealRating.id),
        isNull(commentReport.resolvedAt)
      )
    )})`;
  const nextStatus = comment
    ? sql`case when ${reported} then 'pending' else ${commentStatus} end`
    : sql`null`;
  const unchanged = sql`${mealRating.comment} is not distinct from ${comment ?? null}`;
  // die zuletzt bewertete Ausgabe
  const servingValues = {
    mealId: input.mealId,
    mensaMealId: input.mensaMealId,
    mensaId: serving.mensaId,
    servingDate: serving.date,
    ratedName: serving.name,
    ratedSubtitle: serving.subtitle,
  };
  const [row] = await db
    .insert(mealRating)
    .values({
      id: genId(),
      ...servingValues,
      dishKey: serving.dishKey,
      userId,
      ...values,
      comment: comment ?? null,
      commentStatus,
      commentLocale: comment ? locale : null,
    })
    .onConflictDoUpdate({
      target: [mealRating.userId, mealRating.dishKey],
      // ohne Kommentar im Input bleibt der alte stehen (undefined wird ignoriert)
      set:
        comment === undefined
          ? { ...values, ...servingValues }
          : {
              ...values,
              ...servingValues,
              comment,
              // unveränderter Kommentar behält Status und Prüfung
              commentStatus: sql`case when ${unchanged} then ${mealRating.commentStatus} else (${nextStatus})::comment_status end`,
              commentModeratedAt: sql`case when ${unchanged} then ${mealRating.commentModeratedAt} else null end`,
              commentLocale: sql`case when ${unchanged} then ${mealRating.commentLocale} else ${comment ? locale : null} end`,
            },
    })
    // xmax = 0 nur bei frisch eingefügten Zeilen
    .returning({
      id: mealRating.id,
      status: mealRating.commentStatus,
      created: sql<boolean>`xmax = 0`,
    });
  const changed =
    comment !== undefined &&
    (row?.created || (before?.comment ?? null) !== comment);
  // Likes gelten dem Text: ein neuer oder entfernter Kommentar startet ohne
  if (row && !row.created && changed) {
    await db.delete(commentLike).where(eq(commentLike.ratingId, row.id));
  }
  return {
    result: row?.created ? "created" : "updated",
    ratingId: row?.id ?? "",
    heldComment:
      changed && comment && row?.status === "pending"
        ? { comment, words }
        : null,
  };
}

/**
 * Löscht eine Bewertung des Nutzers, per ID (Meine Daten) oder
 * Gerichtsschlüssel (Detailseite). Gibt den Schlüssel der gelöschten
 * Bewertung zurück (Cache-Invalidierung), `null`, wenn es keine gab.
 */
export async function deleteUserRating(
  userId: string,
  by: { ratingId: string } | { dishKey: string }
): Promise<string | null> {
  const [row] = await db
    .delete(mealRating)
    .where(
      "ratingId" in by
        ? and(eq(mealRating.id, by.ratingId), eq(mealRating.userId, userId))
        : byUser(userId, by.dishKey)
    )
    .returning({ dishKey: mealRating.dishKey });
  return row?.dishKey ?? null;
}
