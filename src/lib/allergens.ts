/**
 * Die 14 kennzeichnungspflichtigen Allergene (EU-Verordnung 1169/2011) mit
 * den Buchstabencodes des Studentenwerks Halle. Zutaten liegen als
 * `Code:Bezeichnung` vor (src/server/pipeline); Untergruppen tragen eine Ziffer
 * hinter dem Buchstaben (A1 Weizengluten, G3 Walnuss, …) und zählen zur
 * Gruppe des Buchstabens. Zahlen-Codes (45 Schwein, 52 vegan, …) sind
 * keine Allergene.
 */
export type AllergenCode =
  | "A"
  | "B"
  | "C"
  | "D"
  | "E"
  | "F"
  | "G"
  | "H"
  | "I"
  | "J"
  | "K"
  | "L"
  | "M"
  | "N";

/** Bezeichnung und Hinweis je Sprache: Wörterbuch `food.allergens` */
export const ALLERGEN_CODES: readonly AllergenCode[] = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
  "I",
  "J",
  "K",
  "L",
  "M",
  "N",
];

type IngredientMessages = import("@/i18n/types").Messages["ingredients"];

/**
 * Bezeichnung einer Kennzeichnung `Code:Bezeichnung`. Auf Deutsch die aus
 * den Daten (wie geliefert), sonst die Übersetzung nach Code aus
 * `ingredients`; unbekannte Codes behalten die Bezeichnung der Daten.
 */
export function ingredientName(
  ingredient: string,
  messages: IngredientMessages,
  locale: string
) {
  const index = ingredient.indexOf(":");
  const code = index < 0 ? ingredient : ingredient.slice(0, index);
  const name = index < 0 ? "" : ingredient.slice(index + 1);
  if (locale === "de") {
    return { code, name };
  }
  const translated = (messages.codes as Record<string, string | undefined>)[
    code
  ];
  return {
    code,
    name: translated ?? (name === "Unbekannt" ? messages.unknown : name),
  };
}

const CODE = /^([A-N])\d?:/;
const VALID = new Set<string>(ALLERGEN_CODES);

export function isAllergenCode(value: string): value is AllergenCode {
  return VALID.has(value);
}

/** Allergen-Gruppen eines Gerichts (sortiert, ohne Duplikate), z. B. ["A", "F"] */
export function allergenGroups(ingredients: readonly string[]): AllergenCode[] {
  const groups = new Set<AllergenCode>();
  for (const ingredient of ingredients) {
    const match = CODE.exec(ingredient);
    if (match) {
      groups.add(match[1] as AllergenCode);
    }
  }
  return [...groups].sort();
}

/** Nur gültige Codes, sortiert und ohne Duplikate (z. B. aus einem Cookie) */
export function normalizeAllergenCodes(
  values: readonly unknown[]
): AllergenCode[] {
  const codes = new Set<AllergenCode>();
  for (const value of values) {
    if (typeof value === "string" && isAllergenCode(value)) {
      codes.add(value);
    }
  }
  return [...codes].sort();
}
