import { describe, expect, test } from "bun:test";
import { exclusionCodes, normalizeExclusionCodes } from "./exclusions";

describe("exclusionCodes", () => {
  test("allergen groups first, then extra markers in fixed order", () => {
    expect(
      exclusionCodes([
        "65:mit Gelatine",
        "F:enthält Milch (einschließlich Laktose)",
        "45:Schwein",
        "A1:enthält Weizengluten",
        "12:enthält Alkohol",
      ])
    ).toEqual(["A", "F", "45", "12", "65"]);
  });

  test("matches whole codes only", () => {
    expect(
      exclusionCodes([
        "145:irgendwas",
        "450:nix",
        "52:vegan",
        "4:mit Geschmacksverstärker",
      ])
    ).toEqual([]);
  });

  test("beef", () => {
    expect(exclusionCodes(["46:Rind", "46:Rind"])).toEqual(["46"]);
  });
});

describe("normalizeExclusionCodes", () => {
  test("drops invalid values and duplicates, keeps fixed order", () => {
    expect(
      normalizeExclusionCodes(["65", "F", 1, "A", "F", "52", "x", null, "45"])
    ).toEqual(["A", "F", "45", "65"]);
  });
});
