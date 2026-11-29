import { pgEnum } from "drizzle-orm/pg-core";

/** Aufruf von /api/sync (src/server/sync-endpoint.ts) */
export const syncScope = pgEnum("sync_scope", [
  "today",
  "week",
  "midnight",
  "warm",
]);
export const syncStatus = pgEnum("sync_status", [
  "running",
  "success",
  /** Sync übernommen, aber Bilder fehlgeschlagen oder Notbremse gezogen */
  "partial",
  "failed",
]);
export const mealChangeField = pgEnum("meal_change_field", [
  "name",
  "subtitle",
  "img_path",
  "price",
  /** je Ausgabe (`meal_change.mensa_meal_id`) */
  "ingredients",
  "extras",
]);
export const logLevel = pgEnum("log_level", ["error", "warn"]);
export const feedbackType = pgEnum("feedback_type", ["contact", "feedback"]);
export const feedbackStatus = pgEnum("feedback_status", ["open", "done"]);
/** Moderation von Bewertungskommentaren (null: Bewertung ohne Kommentar) */
export const commentStatus = pgEnum("comment_status", [
  "pending",
  "approved",
  "rejected",
]);

/** Grund einer Meldung (DSA, src/server/comment-report.ts) */
export const reportReason = pgEnum("report_reason", [
  "illegal",
  "hate",
  "personal",
  "spam",
  "other",
]);
