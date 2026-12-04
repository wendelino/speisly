// Admin: Zustände eines Kommentars und die Buttons dazu (Kommentarliste und
// Bewertungs-Tab der Gerichtsseite). Moderation: src/server/ratings.ts.
import type { Tone } from "@/components/ui/tones";
import type { CommentStatus } from "@/server/queries/admin";

export type CommentView = "held" | "live" | "approved" | "rejected";

export const COMMENT_VIEW: Record<
  CommentView,
  { label: string; tone: Extract<Tone, "sun" | "sky" | "mint" | "rose"> }
> = {
  held: { label: "zurückgehalten", tone: "sun" },
  live: { label: "öffentlich · ungeprüft", tone: "sky" },
  approved: { label: "freigegeben", tone: "mint" },
  rejected: { label: "abgelehnt", tone: "rose" },
};

/** Buttons je Zustand: Ziel-Status und Beschriftung */
export const COMMENT_ACTIONS: Record<CommentView, [CommentStatus, string][]> = {
  held: [
    ["approved", "Freigeben"],
    ["rejected", "Ablehnen"],
  ],
  live: [
    ["approved", "Bestätigen"],
    ["rejected", "Ablehnen"],
  ],
  approved: [
    ["rejected", "Ablehnen"],
    ["pending", "Zurückhalten"],
  ],
  rejected: [
    ["approved", "Freigeben"],
    ["pending", "Zurückhalten"],
  ],
};

export const commentViewOf = (
  status: CommentStatus | null,
  moderatedAt: Date | null
): CommentView =>
  status === "rejected"
    ? "rejected"
    : status === "approved"
      ? moderatedAt
        ? "approved"
        : "live"
      : "held";
