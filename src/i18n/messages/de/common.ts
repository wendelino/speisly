/** Rahmen aller Seiten: Kopf, Fuß, Sprachwahl, Meta-Angaben, 404 */
export default {
  meta: {
    description:
      "Aktuelle Speisepläne der Mensen der Martin-Luther-Universität Halle-Wittenberg",
    keywords: "Speiseplan,Mensa,MLU,Halle,Mensen,Essen,Speisly",
    logoAlt: "Speisly Logo",
    manifestDescription:
      "Speisly - Mensa-Speiseplan der Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – zur Startseite",
    nav: "Weitere Seiten",
    feedback: "Feedback",
    myData: "Meine Daten",
    /** Sprunglink am Seitenanfang (base-layout.astro) */
    skipToContent: "Zum Inhalt springen",
    skipToPlan: "Zum Speiseplan springen",
  },
  language: {
    label: "Sprache",
    choose: "Sprache wählen",
    /** Hinweis bei passender Browsersprache, steht in der Zielsprache */
    suggestion: "Speisly gibt es auch auf Deutsch.",
    switch: "Wechseln",
    dismiss: "Schließen",
  },
  footer: {
    nav: "Fußzeile",
    plan: "Speiseplan",
    contact: "Kontakt",
    feedback: "Feedback",
    privacy: "Datenschutz",
    imprint: "Impressum",
    tagline:
      "Die Speisepläne der Mensen in Halle – schnell, übersichtlich und mit euren Bewertungen.",
    missingTitle: "Fehlt dir was?",
    missingText:
      "Speisly ist noch in Entwicklung und wird ständig besser. Wir freuen uns über jede Idee!",
    giveFeedback: "Feedback geben",
    disclaimer:
      "Alle Angaben ohne Gewähr, insbesondere zu Gerichten, Preisen, Inhaltsstoffen und Allergenen. Die Daten stammen vom Studentenwerk Halle; verbindlich sind die Aushänge in der Mensa.",
    /** „Mit ♥ für die Studis in Halle“: Herz zwischen `before` und `after` */
    madeWithBefore: "Mit",
    love: "Liebe",
    madeWithAfter: "für die Studis in Halle",
  },
  back: "Zurück",
  notFound: {
    title: "Seite nicht gefunden",
    heading: "Hier ist der Teller leer",
    description:
      "Diese Seite gibt’s leider nicht (mehr). Vielleicht findest du dein Gericht auf dem Speiseplan?",
    toPlan: "Zum Speiseplan",
  },
};
