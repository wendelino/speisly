import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Végan",
    veggie: "Végétarien",
    meat: "Viande",
    fish: "Poisson",
    notVeggie: "Présure animale",
  },
  allergens: {
    A: { label: "Gluten", hint: "Blé, seigle, orge, avoine, épeautre" },
    B: { label: "Crustacés", hint: "" },
    C: { label: "Œufs", hint: "" },
    D: { label: "Arachides", hint: "" },
    E: { label: "Soja", hint: "" },
    F: { label: "Lait", hint: "Y compris le lactose" },
    G: { label: "Fruits à coque", hint: "Amandes, noix, noix de cajou, …" },
    H: { label: "Céleri", hint: "" },
    I: { label: "Moutarde", hint: "" },
    J: { label: "Sésame", hint: "" },
    K: { label: "Sulfites", hint: "" },
    L: { label: "Lupin", hint: "" },
    M: { label: "Mollusques", hint: "" },
    N: { label: "Poisson", hint: "" },
  },
} satisfies Messages["food"];
