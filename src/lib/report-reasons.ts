import rating from "@/i18n/messages/de/rating";

/**
 * Gründe für die Meldung eines Kommentars (Meldeverfahren nach Art. 16 DSA).
 * Reihenfolge = Reihenfolge im Dialog. Schlüssel wie Enum `report_reason`.
 * Bezeichnungen je Sprache: Wörterbuch `rating.report.reasons`.
 */
export const REPORT_REASON_KEYS = [
  "illegal",
  "hate",
  "personal",
  "spam",
  "other",
] as const;

export type ReportReason = (typeof REPORT_REASON_KEYS)[number];

/** Deutsche Bezeichnungen für Admin und Benachrichtigungen */
export const REPORT_REASONS: Record<ReportReason, string> =
  rating.report.reasons;

/** Höchstlänge der optionalen Begründung */
export const REPORT_NOTE_MAX = 500;
