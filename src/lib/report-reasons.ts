/**
 * Gründe für die Meldung eines Kommentars (Meldeverfahren nach Art. 16 DSA).
 * Reihenfolge = Reihenfolge im Dialog. Schlüssel wie Enum `report_reason`.
 */
export const REPORT_REASONS = {
  illegal: "Rechtswidriger Inhalt (z. B. strafbar)",
  hate: "Beleidigung, Hass oder Hetze",
  personal: "Persönliche Daten oder Angaben über eine Person",
  spam: "Spam oder Werbung",
  other: "Etwas anderes",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const REPORT_REASON_KEYS = Object.keys(REPORT_REASONS) as [
  ReportReason,
  ...ReportReason[],
];

/** Höchstlänge der optionalen Begründung */
export const REPORT_NOTE_MAX = 500;
