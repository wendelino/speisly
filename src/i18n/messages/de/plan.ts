/**
 * Speiseplan eines Tages (Startseite und /day/[date]): Tagesauswahl,
 * Wischgeste, Mensa-Sprungmarken, Gerichtskarten und leere Zustände. Nur auf
 * dem Server gerendert; was Scripts im Browser brauchen, steht in `filter`,
 * `calendar` und `ui`.
 */
import { plural } from "@/i18n/format";

export default {
  /** Seitentitel für andere Tage als heute */
  title: "Speiseplan {day}",
  /** Seitentitel für heute */
  titleToday: "Speiseplan heute, {day}",
  /** Überschrift (nur für Screenreader) */
  heading: "Speiseplan für {day}",
  daySelector: {
    label: "Tag wählen",
    today: "Heute",
    more: "Mehr",
    calendar: "anderen Tag im Kalender wählen",
    calendarSelected: "Kalender, gewählt: {day}",
  },
  mensaNav: "Zu Mensa springen",
  /** Herz auf der Gerichtskarte (für Screenreader) */
  favorite: "Favorit",
  /** Zahl neben dem Mensa-Namen (für Screenreader) */
  mealCount: plural({ one: "{count} Gericht", other: "{count} Gerichte" }),
  moreMeals: "Weitere Gerichte",
  moreMealsHint: "Buffet & kleine Portionen",
  /** Bewertung auf der Gerichtskarte (für Screenreader) */
  cardRating: plural({
    one: "{rating} von 5 Sternen ({count} Bewertung)",
    other: "{rating} von 5 Sternen ({count} Bewertungen)",
  }),
  /** Hinweis je Mensa, wenn Filter Gerichte ausblenden (lib/filters/boot.ts) */
  hiddenNote: {
    hidden: plural({
      one: "{count} Gericht ausgeblendet",
      other: "{count} Gerichte ausgeblendet",
    }),
    shown: plural({
      one: "{count} ausgeblendetes Gericht wird angezeigt",
      other: "{count} ausgeblendete Gerichte werden angezeigt",
    }),
    show: "Anzeigen",
    hideAgain: "Wieder ausblenden",
  },
  noMeals: {
    dayTitle: "Die Küche bleibt kalt",
    /** `day`: „Heute“, „Morgen“, „Mittwoch, 07.10.26“ … */
    dayText:
      "Für {day} gibt es keine Gerichte. Schau doch an einem anderen Tag vorbei.",
    dayTextUnknown:
      "Für diesen Tag gibt es keine Gerichte. Schau doch an einem anderen Tag vorbei.",
    filterTitle: "Nichts gefunden",
    filterText:
      "Keine Gerichte passen zu deinen Filtern. Probier’s mit einer anderen Auswahl!",
    resetFilter: "Filter zurücksetzen",
  },
};
