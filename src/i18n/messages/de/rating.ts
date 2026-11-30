/**
 * Bewertungen, Kommentare und Aktionen der Detailseite (Merken, Teilen).
 * Im Browser gebraucht (Bewertungs-Dialog, Likes, Melden, Merken/Teilen),
 * daher in CLIENT_NAMESPACES.
 */
import { plural } from "@/i18n/format";

export default {
  /** Kategorien neben der Gesamtbewertung (Dialog und Übersicht) */
  criteria: {
    price: "Preis-Leistung",
    quantity: "Menge",
    taste: "Geschmack",
  },
  /** Bewertungsübersicht (components/rating/rating-summary.astro) */
  summary: {
    empty: "Noch keine Bewertungen",
    emptyHint: "Schon probiert? Sag uns, wie’s geschmeckt hat!",
    /** unter der Ø-Bewertung */
    fromCount: plural({
      one: "aus {count} Bewertung",
      other: "aus {count} Bewertungen",
    }),
    count: plural({ one: "{count} Bewertung", other: "{count} Bewertungen" }),
    /** Vorleser, hinter dem Mensa-Namen */
    mensaCount: plural({
      one: ", {count} Bewertung",
      other: ", {count} Bewertungen",
    }),
    showMore: "Mehr anzeigen",
    showLess: "Weniger anzeigen",
    byMensa: "Nach Mensa",
    recent: "Letzte Ausgaben",
    comments: "Kommentare",
    report: "Melden",
  },
  /** Like-Buttons an Kommentaren (comment-likes-script.astro) */
  likes: {
    label: "Gefällt mir",
    labelCount: "Gefällt mir ({count})",
    own: plural({
      one: "Dein Kommentar, {count} „Gefällt mir“",
      other: "Dein Kommentar, {count} „Gefällt mir“",
    }),
    failed: "Das hat nicht geklappt",
  },
  /** Bewerten-Button (rating-button.astro) */
  button: {
    rate: "Jetzt bewerten",
    change: "Bewertung ändern",
    loading: "Laden...",
  },
  /** Bewertungs-Dialog (rating-dialog.tsx) */
  dialog: {
    title: "Gericht bewerten",
    description:
      "Wie hat’s dir geschmeckt? Deine Sterne helfen allen beim Aussuchen.",
    overall: "Gesamtbewertung *",
    comment: "Kommentar (optional)",
    commentPlaceholder: "Hat super geschmeckt, aber...",
    commentHint:
      "Kommentare erscheinen ohne Namen. Wir lesen sie nach und entfernen, was beleidigt oder anstößig ist.",
    existing: "Deine Bewertung vom {date}",
    delete: "Bewertung löschen",
    confirmDelete: "Möchtest du deine Bewertung wirklich löschen?",
    cancel: "Abbrechen",
    save: "Bewertung speichern",
    saving: "Wird gespeichert...",
    saved: "Bewertung gespeichert",
    saveFailed: "Fehler beim Speichern der Bewertung",
    deleted: "Bewertung gelöscht",
    deleteFailed: "Fehler beim Löschen der Bewertung",
  },
  /** Sterne-Eingabe (star-rating.tsx) */
  stars: {
    star: plural({ one: "{count} Stern", other: "{count} Sterne" }),
    /** Stimmung zu 1 bis 5 Sternen (Gesamtbewertung) */
    moods: {
      1: "Naja",
      2: "Geht so",
      3: "Ganz gut",
      4: "Lecker",
      5: "Ausgezeichnet",
    },
  },
  /** „Kommentar melden“ (comment-report.astro, lib/report-reasons.ts) */
  report: {
    title: "Kommentar melden",
    intro: "Der Kommentar wird sofort ausgeblendet, bis wir ihn geprüft haben.",
    question: "Warum meldest du ihn?",
    /** Gründe, Schlüssel wie Enum `report_reason` */
    reasons: {
      illegal: "Rechtswidriger Inhalt (z. B. strafbar)",
      hate: "Beleidigung, Hass oder Hetze",
      personal: "Persönliche Daten oder Angaben über eine Person",
      spam: "Spam oder Werbung",
      other: "Etwas anderes",
    },
    note: "Begründung",
    optional: "(optional)",
    notePlaceholder: "Was ist an dem Kommentar falsch?",
    cancel: "Abbrechen",
    submit: "Melden",
    thanks:
      "Danke für deine Meldung. Der Kommentar ist ausgeblendet, bis wir ihn geprüft haben.",
    failed: "Das hat nicht geklappt. Bitte versuch es noch einmal.",
  },
  /** Merken und Teilen (components/meal/meal-actions.astro) */
  mealActions: {
    favorite: "Merken",
    favorited: "Gemerkt",
    favoriteAdded: "Zu Favoriten hinzugefügt",
    favoriteRemoved: "Aus Favoriten entfernt",
    share: "Teilen",
    linkCopied: "Link kopiert",
    copyFailed: "Kopieren nicht möglich",
  },
};
