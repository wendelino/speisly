/**
 * Rückmeldungen der Actions (src/actions/index.ts), im Browser als Toast oder
 * Hinweis gezeigt: Fehler und die kurzen Erfolgsmeldungen der Bewertungen.
 * Die Action übernimmt die Sprache der Seite (Referer, src/middleware.ts).
 */
export default {
  generic: "Da ist etwas schiefgelaufen. Bitte versuch es noch einmal.",
  failed: "Das hat nicht geklappt",
  failedLater: "Das hat nicht geklappt. Bitte versuch es später noch einmal.",
  rateLimit:
    "Das ging etwas schnell. Bitte versuch es in ein paar Minuten noch einmal.",
  rating: {
    noConsent: "Bewertungen sind nur mit Cookie-Consent möglich",
    saveFailed: "Fehler beim Speichern der Bewertung",
    deleteFailed: "Fehler beim Löschen der Bewertung",
    notFound: "Keine Bewertung gefunden",
    created: "Bewertung erstellt",
    updated: "Bewertung aktualisiert",
    deleted: "Bewertung gelöscht",
  },
  comment: {
    likeNoConsent: "Liken ist nur mit Cookie-Consent möglich",
    likeOwn: "Den eigenen Kommentar kannst du nicht liken",
    notFound: "Kommentar nicht gefunden",
  },
};
