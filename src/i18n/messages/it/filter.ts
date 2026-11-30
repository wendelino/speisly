import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtri",
    removeMensen: "Rimuovi filtro mense",
    removeExcluded: "Rimuovi filtro ingredienti",
    removeDiet: "Rimuovi filtro “{diet}”",
    onlyDiet: "Solo {diet}",
    mensaChip: plural({ one: "{count} mensa", other: "{count} mense" }),
    excludedChip: plural({
      one: "Senza {count} ingrediente",
      other: "Senza {count} ingredienti",
    }),
  },
  dialog: {
    title: "Filtri",
    description:
      "Scegli alimentazione, ordinamento, ingredienti da escludere e mense preferite.",
    diet: "Alimentazione",
    dietAll: "Tutto",
    sort: "Ordinamento",
    sorts: {
      default: "Predefinito",
      priceAsc: "Prima i più economici",
      priceDesc: "Prima i più cari",
      rating: "Valutazione migliore",
    },
    excluded: {
      title: "Escludi ingredienti",
      none: "Allergeni, maiale, alcol…",
      without: "Senza {list}",
      separator: ", ",
      description:
        "I piatti con uno degli ingredienti scelti spariscono dal menù.",
      allergens: "Allergeni",
      more: "Altri ingredienti",
      disclaimer:
        "Ci basiamo sull’etichettatura dello Studentenwerk, senza garanzia: il filtro non è una certezza né una certificazione halal o kosher. Nel dubbio chiedi in mensa.",
      reset: "Reimposta",
      done: "Fatto",
    },
    mensen: {
      title: "Mense",
      none: "Nessuna selezione = tutte le mense",
      selected: plural({
        one: "{count} selezionata",
        other: "{count} selezionate",
      }),
      selectAll: "Seleziona tutte",
      deselectAll: "Deseleziona tutte",
    },
  },
} satisfies Messages["filter"];
