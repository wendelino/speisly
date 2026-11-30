import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtri",
    removeMensen: "Rimuovi filtro mense",
    removeAllergens: "Rimuovi filtro allergeni",
    removeDiet: "Rimuovi filtro “{diet}”",
    onlyDiet: "Solo {diet}",
    mensaChip: plural({ one: "{count} mensa", other: "{count} mense" }),
    allergenChip: plural({
      one: "Senza {count} allergene",
      other: "Senza {count} allergeni",
    }),
  },
  dialog: {
    title: "Filtri",
    description:
      "Scegli alimentazione, allergeni, ordinamento e mense preferite.",
    diet: "Alimentazione",
    dietAll: "Tutto",
    sort: "Ordinamento",
    sorts: {
      default: "Predefinito",
      priceAsc: "Prima i più economici",
      priceDesc: "Prima i più cari",
      rating: "Valutazione migliore",
    },
    allergens: {
      title: "Nascondi allergeni",
      none: "Niente nascosto",
      without: "Senza {list}",
      separator: ", ",
      disclaimer:
        "I piatti che contengono uno degli allergeni scelti spariscono dal menù. Ci basiamo sulle indicazioni dello Studentenwerk, senza garanzia: il filtro non è una certezza. Nel dubbio chiedi in mensa.",
      reset: "Reimposta allergeni",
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
