/**
 * Filter-Button mit Chips und Filter-Dialog (Ernährung, Allergene,
 * Sortierung, Mensen). Im Browser gebraucht (filter-dialog.tsx), daher in
 * CLIENT_NAMESPACES. Ernährungsformen und Allergene: Namespace `food`.
 */
import { plural } from "@/i18n/format";

export default {
  fab: {
    button: "Filter",
    removeMensen: "Mensa-Filter entfernen",
    removeExcluded: "Zutaten-Filter entfernen",
    /** `diet`: „Vegan“, „Vegetarisch“ */
    removeDiet: "Filter „{diet}“ entfernen",
    onlyDiet: "Nur {diet}",
    /** Chip bei Mensa-Auswahl (lib/filters/boot.ts) */
    mensaChip: plural({ one: "{count} Mensa", other: "{count} Mensen" }),
    /** Chip bei ausgeschlossenen Zutaten (lib/filters/boot.ts) */
    excludedChip: plural({
      one: "Ohne {count} Zutat",
      other: "Ohne {count} Zutaten",
    }),
  },
  dialog: {
    title: "Filter",
    description:
      "Wähle Ernährungsform, Sortierung, auszuschließende Zutaten und Lieblingsmensen.",
    diet: "Ernährung",
    /** Ernährungsform ohne Einschränkung */
    dietAll: "Alles",
    sort: "Sortierung",
    sorts: {
      default: "Standard",
      priceAsc: "Günstigste zuerst",
      priceDesc: "Teuerste zuerst",
      rating: "Beste Bewertung",
    },
    excluded: {
      title: "Zutaten ausschließen",
      /** Untertitel ohne Auswahl: was sich ausschließen lässt */
      none: "Allergene, Schwein, Alkohol …",
      /** `list`: gewählte Zutaten, getrennt mit `separator` */
      without: "Ohne {list}",
      separator: ", ",
      description:
        "Gerichte mit einer der gewählten Zutaten verschwinden aus dem Speiseplan.",
      /** Überschriften der beiden Listen im Unter-Drawer */
      allergens: "Allergene",
      more: "Weitere Zutaten",
      disclaimer:
        "Grundlage ist die Kennzeichnung des Studentenwerks, ohne Gewähr: Der Filter ist keine Garantie und kein Halal- oder Koscher-Siegel. Frag im Zweifel in der Mensa nach.",
      reset: "Zurücksetzen",
      done: "Fertig",
    },
    mensen: {
      title: "Mensen",
      none: "Keine Auswahl = alle Mensen",
      selected: plural({
        one: "{count} ausgewählt",
        other: "{count} ausgewählt",
      }),
      selectAll: "Alle auswählen",
      deselectAll: "Alle abwählen",
    },
  },
};
