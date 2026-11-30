import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Vegano",
    veggie: "Vegetariano",
    meat: "Carne",
    fish: "Pesce",
    notVeggie: "Caglio animale",
  },
  allergens: {
    A: {
      label: "Glutine",
      hint: "Frumento, segale, orzo, avena, farro",
    },
    B: { label: "Crostacei", hint: "" },
    C: { label: "Uova", hint: "" },
    D: { label: "Arachidi", hint: "" },
    E: { label: "Soia", hint: "" },
    F: { label: "Latte", hint: "incluso lattosio" },
    G: {
      label: "Frutta a guscio",
      hint: "Mandorle, noci, anacardi, …",
    },
    H: { label: "Sedano", hint: "" },
    I: { label: "Senape", hint: "" },
    J: { label: "Sesamo", hint: "" },
    K: { label: "Solfiti", hint: "" },
    L: { label: "Lupini", hint: "" },
    M: { label: "Molluschi", hint: "" },
    N: { label: "Pesce", hint: "" },
  },
  exclusions: {
    "45": { label: "Maiale", hint: "" },
    "46": { label: "Manzo", hint: "" },
    "12": { label: "Alcol", hint: "" },
    "65": { label: "Gelatina", hint: "di solito di maiale" },
  },
} satisfies Messages["food"];
