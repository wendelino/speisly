import { ALLERGEN_CODES, type AllergenCode, allergenGroups } from "./allergens";

/**
 * Was sich im Filter „Zutaten ausschließen“ abwählen lässt: die 14
 * Allergen-Gruppen (lib/allergens.ts) und einige Zahlen-Kennzeichnungen des
 * Studentenwerks, die für Religion oder Lebensweise wichtig sind. Es zählt
 * nur die Kennzeichnung: Ein Gericht ohne Code 45 gilt als ohne Schwein,
 * zertifiziert halal o. ä. ist damit nichts.
 *
 * Bezeichnungen je Sprache: Allergene `food.allergens`, die übrigen
 * `food.exclusions`.
 */
export type ExtraExclusion = "45" | "46" | "12" | "65";

/** Schwein, Rind, Alkohol, Gelatine (Reihenfolge im Dialog) */
export const EXTRA_EXCLUSIONS: readonly ExtraExclusion[] = [
  "45",
  "46",
  "12",
  "65",
];

export type ExclusionCode = AllergenCode | ExtraExclusion;

/** Alle Codes in fester Reihenfolge: Allergene, dann die übrigen */
export const EXCLUSION_CODES: readonly ExclusionCode[] = [
  ...ALLERGEN_CODES,
  ...EXTRA_EXCLUSIONS,
];

const VALID = new Set<string>(EXCLUSION_CODES);
const EXTRA = new Set<string>(EXTRA_EXCLUSIONS);
const NUMBER_CODE = /^(\d+):/;

export function isExclusionCode(value: string): value is ExclusionCode {
  return VALID.has(value);
}

/**
 * Ausschließbare Codes eines Gerichts (Zutaten als `Code:Bezeichnung`):
 * Allergen-Gruppen und die übrigen Kennzeichnungen, z. B. ["A", "F", "45"]
 */
export function exclusionCodes(
  ingredients: readonly string[]
): ExclusionCode[] {
  const extras = new Set<ExtraExclusion>();
  for (const ingredient of ingredients) {
    const code = NUMBER_CODE.exec(ingredient)?.[1];
    if (code && EXTRA.has(code)) {
      extras.add(code as ExtraExclusion);
    }
  }
  return [
    ...allergenGroups(ingredients),
    ...EXTRA_EXCLUSIONS.filter((code) => extras.has(code)),
  ];
}

/** Nur gültige Codes, ohne Duplikate, in fester Reihenfolge (z. B. aus einem Cookie) */
export function normalizeExclusionCodes(
  values: readonly unknown[]
): ExclusionCode[] {
  const codes = new Set(
    values.filter(
      (value): value is ExclusionCode =>
        typeof value === "string" && isExclusionCode(value)
    )
  );
  return EXCLUSION_CODES.filter((code) => codes.has(code));
}
