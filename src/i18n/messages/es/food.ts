import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Vegano",
    veggie: "Vegetariano",
    meat: "Carne",
    fish: "Pescado",
    notVeggie: "Cuajo animal",
  },
  allergens: {
    A: { label: "Gluten", hint: "trigo, centeno, cebada, avena, espelta" },
    B: { label: "Crustáceos", hint: "" },
    C: { label: "Huevo", hint: "" },
    D: { label: "Cacahuetes", hint: "" },
    E: { label: "Soja", hint: "" },
    F: { label: "Leche", hint: "incluida la lactosa" },
    G: {
      label: "Frutos de cáscara",
      hint: "almendras, nueces, anacardos, …",
    },
    H: { label: "Apio", hint: "" },
    I: { label: "Mostaza", hint: "" },
    J: { label: "Sésamo", hint: "" },
    K: { label: "Sulfitos", hint: "" },
    L: { label: "Altramuces", hint: "" },
    M: { label: "Moluscos", hint: "" },
    N: { label: "Pescado", hint: "" },
  },
  exclusions: {
    "45": { label: "Cerdo", hint: "" },
    "46": { label: "Vacuno", hint: "" },
    "12": { label: "Alcohol", hint: "" },
    "65": { label: "Gelatina", hint: "suele ser de cerdo" },
  },
} satisfies Messages["food"];
