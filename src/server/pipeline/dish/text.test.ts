import { describe, expect, test } from "bun:test";
import { dishTextOf, genericNameOf, normalizeDishText } from "./text";

describe("normalizeDishText", () => {
  test("ignores case, punctuation, spaces and markers; spells out umlauts", () => {
    expect(normalizeDishText("Riesen-Currywurst [15]")).toBe(
      "riesencurrywurst"
    );
    expect(normalizeDishText("riesen currywurst")).toBe("riesencurrywurst");
    expect(normalizeDishText("Ähren-Öl Übermut Straße")).toBe(
      "aehrenoeluebermutstrasse"
    );
    expect(normalizeDishText("5-er Sushi")).toBe(
      normalizeDishText("5er-Sushi")
    );
    // andere Zeichen als ASCII und Umlaute entfallen
    expect(normalizeDishText("Crème")).toBe("crme");
  });
});

describe("genericNameOf", () => {
  test("recognizes generic names, also misspelled", () => {
    expect(genericNameOf("tagessuppe")).toBe("tagessuppe");
    expect(genericNameOf("tagesuppe")).toBe("tagessuppe");
    expect(genericNameOf("tomatensuppe")).toBeNull();
  });
});

describe("dishTextOf", () => {
  test("normal dish: the name within its meal, the side dish does not count", () => {
    expect(
      dishTextOf({ mealId: "m1", name: "Gemüsecurry", subtitle: "mit Reis" })
    ).toEqual({ scope: "meal:m1", text: "gemuesecurry", label: "Gemüsecurry" });
  });

  test("generic name: the subtitle across all meals", () => {
    const soup = { name: "Tagessuppe", subtitle: "Linsen-Suppe " };
    expect(dishTextOf({ mealId: "m1", ...soup })).toEqual({
      scope: "text:tagessuppe",
      text: "linsensuppe",
      label: "Linsen-Suppe",
    });
    expect(dishTextOf({ mealId: "m2", ...soup, name: "Tagesuppe" }).scope).toBe(
      "text:tagessuppe"
    );
  });

  test("generic name without subtitle: like a normal dish", () => {
    expect(
      dishTextOf({ mealId: "m1", name: "Tagessuppe", subtitle: "" }).scope
    ).toBe("meal:m1");
  });
});
