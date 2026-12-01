import { describe, expect, test } from "bun:test";
import {
  cleanDishText,
  cleanExtras,
  dishTextOf,
  genericNameOf,
  normalizeDishText,
} from "./text";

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

describe("cleanDishText", () => {
  test("removes markers and code lists, also in the middle", () => {
    expect(cleanDishText("dazu Gewürzgurke [15]")).toBe("dazu Gewürzgurke");
    expect(cleanDishText("Giant-Burger [15] mit Peperonicreme, Tomate,")).toBe(
      "Giant-Burger mit Peperonicreme, Tomate"
    );
    expect(cleanDishText("Remouladensauce [15] (15,C,F,A1)")).toBe(
      "Remouladensauce"
    );
    expect(cleanDishText("Metaxasauce (15) (1,12,15,E)")).toBe("Metaxasauce");
    expect(cleanDishText("Gnocchi  (F,A1)")).toBe("Gnocchi");
    expect(cleanDishText("Dip (F, A1)")).toBe("Dip");
    expect(cleanDishText("[15] Burger")).toBe("Burger");
  });

  test("removes trailing commas", () => {
    expect(cleanDishText("Chickenburger mit Salsa, Remoulade,,")).toBe(
      "Chickenburger mit Salsa, Remoulade"
    );
    expect(cleanDishText("Lasagne mit Sojabologneseb [15],")).toBe(
      "Lasagne mit Sojabologneseb"
    );
  });

  test("leaves other texts untouched, including whitespace", () => {
    for (const text of [
      "Gemüsemix ",
      "Pizza (vegan)",
      'Pasta "Florentiner Art"',
      "Fish & Chips",
    ]) {
      expect(cleanDishText(text)).toBe(text);
    }
  });

  test("keeps the dish key", () => {
    for (const text of ["Riesen-Currywurst [15]", "Burger mit Salsa und,"]) {
      expect(normalizeDishText(cleanDishText(text))).toBe(
        normalizeDishText(text)
      );
    }
  });
});

describe("cleanExtras", () => {
  test("drops code-only entries and duplicates", () => {
    expect(
      cleanExtras(["Rotkohl (1)", "Rotkohl [15] (15)", "(A1,C,F,H,45)", "Reis"])
    ).toEqual(["Rotkohl", "Reis"]);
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
