import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Vegan",
    veggie: "Vegetarian",
    meat: "Meat",
    fish: "Fish",
    notVeggie: "Animal rennet",
  },
  allergens: {
    A: { label: "Gluten", hint: "wheat, rye, barley, oats, spelt" },
    B: { label: "Crustaceans", hint: "" },
    C: { label: "Egg", hint: "" },
    D: { label: "Peanuts", hint: "" },
    E: { label: "Soy", hint: "" },
    F: { label: "Milk", hint: "incl. lactose" },
    G: { label: "Tree nuts", hint: "almonds, walnuts, cashews, …" },
    H: { label: "Celery", hint: "" },
    I: { label: "Mustard", hint: "" },
    J: { label: "Sesame", hint: "" },
    K: { label: "Sulphites", hint: "" },
    L: { label: "Lupin", hint: "" },
    M: { label: "Molluscs", hint: "" },
    N: { label: "Fish", hint: "" },
  },
} satisfies Messages["food"];
