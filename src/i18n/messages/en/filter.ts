import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filter",
    removeMensen: "Remove canteen filter",
    removeAllergens: "Remove allergen filter",
    removeDiet: "Remove “{diet}” filter",
    onlyDiet: "{diet} only",
    mensaChip: plural({ one: "{count} canteen", other: "{count} canteens" }),
    allergenChip: plural({
      one: "Without {count} allergen",
      other: "Without {count} allergens",
    }),
  },
  dialog: {
    title: "Filter",
    description: "Choose your diet, allergens, sorting and favourite canteens.",
    diet: "Diet",
    dietAll: "Everything",
    sort: "Sort by",
    sorts: {
      default: "Default",
      priceAsc: "Cheapest first",
      priceDesc: "Most expensive first",
      rating: "Best rated",
    },
    allergens: {
      title: "Hide allergens",
      none: "Nothing hidden",
      without: "Without {list}",
      separator: ", ",
      disclaimer:
        "Dishes containing any of the selected allergens disappear from the menu. This is based on information from the Studentenwerk and comes without guarantee: the filter cannot rule out allergens. If in doubt, ask at the canteen.",
      reset: "Reset allergens",
    },
    mensen: {
      title: "Canteens",
      none: "No selection = all canteens",
      selected: plural({
        one: "{count} selected",
        other: "{count} selected",
      }),
      selectAll: "Select all",
      deselectAll: "Deselect all",
    },
  },
} satisfies Messages["filter"];
