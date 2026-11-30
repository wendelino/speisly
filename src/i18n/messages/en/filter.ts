import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filter",
    removeMensen: "Remove canteen filter",
    removeExcluded: "Remove ingredient filter",
    removeDiet: "Remove “{diet}” filter",
    onlyDiet: "{diet} only",
    mensaChip: plural({ one: "{count} canteen", other: "{count} canteens" }),
    excludedChip: plural({
      one: "Without {count} ingredient",
      other: "Without {count} ingredients",
    }),
  },
  dialog: {
    title: "Filter",
    description:
      "Choose your diet, sorting, ingredients to exclude and favourite canteens.",
    diet: "Diet",
    dietAll: "Everything",
    sort: "Sort by",
    sorts: {
      default: "Default",
      priceAsc: "Cheapest first",
      priceDesc: "Most expensive first",
      rating: "Best rated",
    },
    excluded: {
      title: "Exclude ingredients",
      none: "Allergens, pork, alcohol …",
      without: "Without {list}",
      separator: ", ",
      description:
        "Dishes containing any of the selected ingredients disappear from the menu.",
      allergens: "Allergens",
      more: "Other ingredients",
      disclaimer:
        "Based on the Studentenwerk’s labelling, without guarantee: the filter is no guarantee and no halal or kosher certification. If in doubt, ask at the canteen.",
      reset: "Reset",
      done: "Done",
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
