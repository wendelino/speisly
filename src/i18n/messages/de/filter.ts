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
    removeAllergens: "Allergen-Filter entfernen",
    /** `diet`: „Vegan“, „Vegetarisch“ */
    removeDiet: "Filter „{diet}“ entfernen",
    onlyDiet: "Nur {diet}",
    /** Chip bei Mensa-Auswahl (lib/filters/boot.ts) */
    mensaChip: plural({ one: "{count} Mensa", other: "{count} Mensen" }),
    /** Chip bei ausgeblendeten Allergenen (lib/filters/boot.ts) */
    allergenChip: plural({
      one: "Ohne {count} Allergen",
      other: "Ohne {count} Allergene",
    }),
  },
  dialog: {
    title: "Filter",
    description:
      "Wähle Ernährungsform, Allergene, Sortierung und Lieblingsmensen.",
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
    allergens: {
      title: "Allergene ausblenden",
      none: "Nichts ausgeblendet",
      /** `list`: gewählte Allergene, getrennt mit `separator` */
      without: "Ohne {list}",
      separator: ", ",
      disclaimer:
        "Gerichte, die eines der gewählten Allergene enthalten, verschwinden aus dem Speiseplan. Grundlage sind die Angaben des Studentenwerks, ohne Gewähr: Der Filter ist keine Garantie. Frag im Zweifel in der Mensa nach.",
      reset: "Allergene zurücksetzen",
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
