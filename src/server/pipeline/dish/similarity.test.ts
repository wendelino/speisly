import { describe, expect, test } from "bun:test";
import { compareDishTexts, editDistance, isTypo } from "./similarity";
import { normalizeDishText } from "./text";

const typo = (a: string, b: string) =>
  isTypo(compareDishTexts(normalizeDishText(a), normalizeDishText(b)));

describe("editDistance", () => {
  test("insert, delete, replace and swapping neighbours cost 1", () => {
    expect(editDistance("quinoa", "quinoa")).toBe(0);
    expect(editDistance("qiunoa", "quinoa")).toBe(1);
    expect(editDistance("tagesuppe", "tagessuppe")).toBe(1);
    expect(editDistance("lachs", "lauch")).toBe(2);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("abc", "")).toBe(3);
  });
});

describe("isTypo", () => {
  // Paare aus dem Namensverlauf der API (Stand Nov. 2026)
  test.each([
    ["Qiunoa-Erbsen-Frikadelle", "Quinoa-Erbsen-Frikadelle"],
    ["Lasagne mit Sojabolognese,", "Lasagne mit Sojabologneseb [15],"],
    ["Ungarische Gulaschtopf", "Ungarischer Gulaschtopf"],
    ["5-er Sushi mit gepickelten Gemüse", "5-er Sushi mit gepickeltem Gemüse"],
    ["Tomatnsuppe", "Tomatensuppe"],
  ])("same dish: %s / %s", (a, b) => {
    expect(typo(a, b)).toBe(true);
  });

  test.each([
    ["Schweinegulasch Jäger Art", "Rindergulasch Jäger Art"],
    ["Hähnchenkeule BBQ", "Hähnchencurry BBQ"],
    ["Spaghetti Napoli", "Pasta Napoli"],
    ["Waldpilzragout mit Spätzle", "Pilzragout mit Spätzle"],
    // über 0,9 ähnlich wäre es bei längeren Namen, aber 4 Änderungen
    [
      "Bunter Gemüseteller mit Soja-Kräutersauce",
      "Bunter Gemüseteller mit Kräutersauce",
    ],
    ["Lachsfilet", "Lauchfilet"],
    ["3er-Sushi mit Gemüse", "5er-Sushi mit Gemüse"],
    ["Rindgulasch", "Tomatensuppe"],
  ])("different dish: %s / %s", (a, b) => {
    expect(typo(a, b)).toBe(false);
  });

  test("a guard word on one side only is never a typo", () => {
    const comparison = compareDishTexts("tofuwrap", "tofowrap");
    expect(comparison.edits).toBe(1);
    expect(comparison.guardConflict).toBe(true);
    expect(isTypo(comparison)).toBe(false);
  });
});
