/**
 * Einzelne Seiten: Favoriten, Meine Daten, Kontakt, Feedback, Offline. Nur
 * auf dem Server; was das Script einer Seite braucht (`script`), bettet die
 * Seite selbst als JSON ein (`data-texts`), damit es nicht jede Seite
 * mitträgt.
 */
import { plural } from "@/i18n/format";

export default {
  favorites: {
    title: "Favoriten",
    description: "Deine Lieblingsgerichte und wann es sie wieder gibt.",
    heading: "Deine Favoriten",
    intro:
      "Merk dir Gerichte auf ihrer Seite mit dem Herz. Hier siehst du, wann es sie wieder gibt.",
    pushTitle: "Benachrichtigungen",
    pushText:
      "Wir sagen dir am Vorabend Bescheid, wenn ein Favorit auf dem Plan steht.",
    loading: "Lade Favoriten…",
    remove: "Aus Favoriten entfernen",
    script: {
      empty: "Noch keine Favoriten. Tippe auf einem Gericht auf „Merken“.",
      loadFailed: "Favoriten konnten nicht geladen werden. Bist du online?",
      /** nächster Termin: `{day}` „Morgen“ oder „Mi. 7. Okt.“ */
      next: "{day} · {mensen}",
      notPlanned: "Gerade nicht geplant",
      notPlannedLast: "Gerade nicht geplant · zuletzt {day}",
      enable: "Aktivieren",
      disable: "Deaktivieren",
      pushUnsupported:
        "Dein Browser unterstützt keine Benachrichtigungen. Auf dem iPhone geht das, wenn du Speisly zum Home-Bildschirm hinzufügst.",
      pushBlocked:
        "Benachrichtigungen sind im Browser blockiert. Erlaube sie in den Website-Einstellungen.",
      pushActive:
        "Aktiv: Am Vorabend kommt eine Nachricht, wenn ein Favorit auf dem Plan steht.",
    },
  },
  myData: {
    title: "Meine Daten",
    description:
      "Deine Bewertungen, Kommentare, Likes und Favoriten bei Speisly – ansehen, exportieren oder löschen.",
    heading: "Meine Daten",
    intro:
      "Alles, was Speisly zu diesem Browser gespeichert hat. Ein Konto gibt es nicht: Wir erkennen dich nur an einem Cookie.",
    favoritesTitle: "Favoriten & Benachrichtigungen",
    favoritesHint: "Deine gemerkten Gerichte",
    /** Preisgruppe (lib/price-group.ts); Bezeichnungen: `meal.prices` */
    priceTitle: "Meine Preise",
    priceText:
      "Welche Preise zahlst du? Speiseplan und Sortierung zeigen dann diese. Gespeichert nur in diesem Browser.",
    ratings: "Bewertungen",
    loading: "Lade deine Daten…",
    likes: "„Gefällt mir“",
    exportTitle: "Daten exportieren",
    exportText:
      "Lädt alles oben Gezeigte als JSON-Datei herunter, inklusive deiner Favoriten.",
    exportButton: "Als JSON herunterladen",
    deleteTitle: "Alle meine Daten löschen",
    deleteText:
      "Löscht deine Bewertungen und Kommentare, deine Likes, deine Favoriten und die Benachrichtigungen auf diesem Gerät. Das lässt sich nicht rückgängig machen.",
    deleteAll: "Alles löschen",
    deleteConfirm: "Ja, endgültig löschen",
    cancel: "Abbrechen",
    browserNote:
      "Deine Daten hängen an diesem Browser. In einem anderen Browser, im privaten Fenster oder nach dem Löschen der Cookies startest du ohne sie.",
    edit: "Bearbeiten",
    remove: "Löschen",
    script: {
      status: {
        pending: "Wird geprüft",
        approved: "Veröffentlicht",
        rejected: "Nicht veröffentlicht",
      },
      /** Status eines freigegebenen Kommentars mit Likes */
      statusLikes: plural({
        one: "{status} · {count} „Gefällt mir“",
        other: "{status} · {count} „Gefällt mir“",
      }),
      noFavorites: "Noch keine Gerichte gemerkt",
      favoritesCount: plural({
        one: "{count} Gericht gemerkt",
        other: "{count} Gerichte gemerkt",
      }),
      editLabel: "{meal}: Bewertung bearbeiten",
      removeLabel: "{meal}: Bewertung löschen",
      confirmRemove: "Wirklich löschen?",
      retry: "Fehler – nochmal?",
      noRatings: "Du hast noch nichts bewertet.",
      loadFailed: "Deine Daten konnten nicht geladen werden. Bist du online?",
      /** vor dem Hinweis zum Browser */
      since: "Gespeichert seit {date}.",
      deleted: "Alles gelöscht.",
      /** steht in der exportierten Datei */
      exportNote:
        "Daten, die Speisly zur pseudonymen Kennung dieses Browsers gespeichert hat.",
    },
  },
  contact: {
    title: "Kontakt",
    description: "Fragen, Ideen oder einen Fehler entdeckt? Schreib uns.",
    heading: "Schreib uns",
    intro:
      "Fragen, Ideen oder ein Fehler entdeckt? Wir melden uns schnellstmöglich bei dir.",
  },
  feedback: {
    title: "Feedback",
    description:
      "Erzähl uns, was dir an Speisly gefällt und was wir besser machen können.",
    heading: "Wie gefällt dir Speisly?",
    intro:
      "Erzähl uns, was dir gefällt oder was wir besser machen können. Name und E-Mail-Adresse brauchst du dafür nicht.",
  },
  /** Kontakt- und Feedback-Formular (components/forms/contact-form.astro) */
  form: {
    email: "Deine E-Mail-Adresse",
    emailPlaceholder: "deine.email@beispiel.de",
    contactMessage: "Deine Nachricht",
    feedbackMessage: "Was denkst du?",
    contactPlaceholder:
      "Schreib uns einfach, was du auf dem Herzen hast. Wir hören gerne zu!",
    feedbackPlaceholder: "Ich finde die Ladezeiten super! Aber ...",
    /** `{link}`: Link mit `privacyLink` */
    consent:
      "Ich habe die {link} gelesen und stimme der Verarbeitung meiner Daten zu.",
    privacyLink: "Datenschutzerklärung",
    submitContact: "Abschicken",
    submitFeedback: "Feedback abschicken",
    sending: "Wird verschickt...",
    successContact:
      "Danke! Wir haben deine Nachricht erhalten und melden uns bald.",
    successFeedback: "Danke für dein Feedback!",
    script: {
      emailMissing: "Deine E-Mail-Adresse fehlt noch.",
      emailInvalid: "Das sieht nicht nach einer gültigen E-Mail-Adresse aus.",
      messageTooShort: "Bitte schreib mindestens {min} Zeichen.",
      consentMissing: "Bitte stimme der Datenschutzerklärung zu.",
    },
  },
  offline: {
    title: "Offline",
    heading: "Gerade kein Netz",
    description:
      "Diese Seite war noch nicht gespeichert. Sobald du wieder Netz hast, geht’s weiter.",
    toPlan: "Zum Speiseplan",
    available: "Offline verfügbar:",
    /** Hinweis oben, wenn die Seite aus dem Cache kommt */
    banner: "Offline – du siehst den zuletzt geladenen Stand",
    script: {
      home: "Startseite (zuletzt geladen)",
    },
  },
};
