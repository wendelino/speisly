import { describe, expect, test } from "bun:test";
import de from "@/i18n/messages/de";
import {
  ALLERGEN_CODES,
  allergenGroups,
  ingredientName,
  isAllergenCode,
  normalizeAllergenCodes,
} from "./allergens";

describe("allergenGroups", () => {
  test("maps sub codes to their group and dedupes", () => {
    expect(
      allergenGroups([
        "A1:enthält Weizengluten",
        "A3:enthält Hafergluten",
        "F:enthält Milch (einschließlich Laktose)",
        "G2:enthält Mandeln",
        "G3:enthält Wallnuss",
      ])
    ).toEqual(["A", "F", "G"]);
  });

  test("ignores numeric markers and unknown codes", () => {
    expect(
      allergenGroups(["45:Schwein", "52:vegan", "X:irgendwas", "Z1:nix"])
    ).toEqual([]);
  });

  test("returns sorted codes", () => {
    expect(allergenGroups(["N:enthält Fisch", "C:enthält Ei"])).toEqual([
      "C",
      "N",
    ]);
  });

  test("empty input", () => {
    expect(allergenGroups([])).toEqual([]);
  });
});

describe("normalizeAllergenCodes", () => {
  test("drops invalid values and duplicates", () => {
    expect(normalizeAllergenCodes(["F", 1, "A", "F", "x", null, "Z"])).toEqual([
      "A",
      "F",
    ]);
  });
});

describe("ALLERGEN_CODES", () => {
  test("covers A to N exactly once", () => {
    const codes = [...ALLERGEN_CODES];
    expect(codes.join("")).toBe("ABCDEFGHIJKLMN");
    for (const code of codes) {
      expect(isAllergenCode(code)).toBe(true);
    }
    expect(isAllergenCode("O")).toBe(false);
  });
});

describe("ingredientName", () => {
  test("translated by code, unknown codes keep the data label", () => {
    // Deutsch: Bezeichnung aus den Daten, wie geliefert
    expect(ingredientName("1:Farbstoffe", de.ingredients, "de")).toEqual({
      code: "1",
      name: "Farbstoffe",
    });
    const en = {
      ...de.ingredients,
      codes: { ...de.ingredients.codes, A1: "contains wheat gluten" },
      unknown: "Unknown",
    };
    expect(ingredientName("A1:enthält Weizengluten", en, "en").name).toBe(
      "contains wheat gluten"
    );
    expect(ingredientName("99:Neu", en, "en")).toEqual({
      code: "99",
      name: "Neu",
    });
    expect(ingredientName("Grillen:Unbekannt", en, "en").name).toBe("Unknown");
  });
});
