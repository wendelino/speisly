/**
 * Detailseite eines Gerichts (pages/meal/[mealId].astro), Preise,
 * Inhaltsstoffe, Angebotshistorie (Server Island) und OpenGraph-Bild. Nur
 * auf dem Server; was Scripts brauchen, steht in `rating`.
 */
import { plural } from "@/i18n/format";

export default {
  /** Preis mit Währung in Texten (Beschreibung, OG-Bild) */
  price: "{price} €",
  /** ohne Preis aus der API (Gäste/Mitarbeitende) */
  noPrice: "–",
  /** Beschreibung der Seite (auch og:description), Sätze nacheinander */
  description: {
    prices:
      "Preise: Student*in {student}, Mitarbeiter*in {staff}, Gast {guest}.",
    rating: plural({
      one: "Bewertung: {avg} von 5 Sternen ({count} Bewertung).",
      other: "Bewertung: {avg} von 5 Sternen ({count} Bewertungen).",
    }),
  },
  extras: "Dazu gibt’s",
  /** Deutscher Text des Gerichts, wenn der Name übersetzt ist (an der Theke wiedererkennen) */
  original: "Original: {name}",
  tabs: {
    label: "Details zum Gericht",
    ratings: "Bewertungen",
    ingredients: "Inhaltsstoffe",
    ingredientsShort: "Zutaten",
    history: "Angebotshistorie",
    historyShort: "Historie",
    /** Anzahl hinter dem Reiter (für Screenreader) */
    count: plural({ one: "{count} Eintrag", other: "{count} Einträge" }),
  },
  /** Preis-Kacheln (components/meal/price-tiles.astro) */
  prices: {
    student: "Student*in",
    staff: "Mitarbeiter*in",
    guest: "Besucher*in",
    none: "kein Preis angegeben",
  },
  /** components/meal/ingredients-list.astro */
  ingredients: {
    empty: "Keine Angaben zu Inhaltsstoffen.",
    disclaimer:
      "Angaben ohne Gewähr. Verbindlich sind die Aushänge in der Mensa – frag bei Allergien oder Unverträglichkeiten im Zweifel vor Ort nach.",
    moreInfo: "Mehr über Zusatzstoffe und Allergene",
  },
  /** Angebotshistorie (components/meal/meal-serving-stats.astro) */
  history: {
    empty: "Noch keine Angebotsdaten vorhanden",
    servings: plural({ one: "Angebot", other: "Angebote" }),
    mensas: plural({ one: "Mensa", other: "Mensen" }),
    last: "zuletzt",
    firstServed: "Erstmals am {date}",
    /** Anzahl der Angebote je Mensa */
    times: "{count}×",
    range: "{from} – {to}",
  },
  /** Texte im OpenGraph-Bild (server/og/meal-og-image.tsx) */
  og: {
    /** hinter Sternen und Ø-Bewertung */
    rating: plural({
      one: "· {count} Bewertung · {price}",
      other: "· {count} Bewertungen · {price}",
    }),
    noRatings: "Noch keine Bewertungen · {price}",
  },
};
