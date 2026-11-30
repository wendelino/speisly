/**
 * Ernährung und Allergene (feste Listen). Im Browser gebraucht (Filter),
 * daher in CLIENT_NAMESPACES. Kennzeichnungen nach Code: `ingredients`.
 */
export default {
  /** Ernährungs-Badges (lib/ingredients.ts) */
  diet: {
    vegan: "Vegan",
    veggie: "Vegetarisch",
    meat: "Fleisch",
    fish: "Fisch",
    notVeggie: "Tierischer Lab",
  },
  /** Die 14 Allergen-Gruppen (lib/allergens.ts), `hint` optional */
  allergens: {
    A: { label: "Gluten", hint: "Weizen, Roggen, Gerste, Hafer, Dinkel" },
    B: { label: "Krebstiere", hint: "" },
    C: { label: "Ei", hint: "" },
    D: { label: "Erdnüsse", hint: "" },
    E: { label: "Soja", hint: "" },
    F: { label: "Milch", hint: "inkl. Laktose" },
    G: { label: "Schalenfrüchte", hint: "Mandeln, Walnüsse, Cashew, …" },
    H: { label: "Sellerie", hint: "" },
    I: { label: "Senf", hint: "" },
    J: { label: "Sesam", hint: "" },
    K: { label: "Sulfite", hint: "" },
    L: { label: "Lupine", hint: "" },
    M: { label: "Weichtiere", hint: "" },
    N: { label: "Fisch", hint: "" },
  },
  /** Weitere ausschließbare Kennzeichnungen (lib/exclusions.ts), `hint` optional */
  exclusions: {
    "45": { label: "Schwein", hint: "" },
    "46": { label: "Rind", hint: "" },
    "12": { label: "Alkohol", hint: "" },
    "65": { label: "Gelatine", hint: "meist vom Schwein" },
  },
};
