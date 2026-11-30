import { describe, expect, test } from "bun:test";
import { newDishKey } from "./key";
import { type KnownText, matchDishTexts, resolveOpenCases } from "./match";
import { type DishText, dishTextId, dishTextOf } from "./text";

const text = (mealId: string, name: string, subtitle = ""): DishText =>
  dishTextOf({ mealId, name, subtitle });
const known = (mealId: string, name: string, dishKey: string): KnownText => ({
  ...text(mealId, name),
  dishKey,
});

function decide(pending: DishText[], knownTexts: KnownText[]) {
  const { decisions, open } = matchDishTexts(pending, knownTexts);
  return {
    open,
    of: (t: DishText) => decisions.get(dishTextId(t)),
  };
}

describe("matchDishTexts", () => {
  test("1: a known text keeps its key", () => {
    const t = text("1", "Riesen-Currywurst [15]");
    const { of } = decide([t], [known("1", "Riesen-Currywurst", "K1")]);
    expect(of(t)).toMatchObject({ dishKey: "K1", source: "exakt" });
  });

  test("2: a typo takes the key of the known text", () => {
    const t = text("1466", "Quinoa-Erbsen-Frikadelle");
    const { of } = decide(
      [t],
      [known("1466", "Qiunoa-Erbsen-Frikadelle", "K1")]
    );
    expect(of(t)).toMatchObject({
      dishKey: "K1",
      source: "tippfehler",
      matched: "Qiunoa-Erbsen-Frikadelle",
    });
  });

  test("3: another dish under the same id gets a new key", () => {
    const t = text("1565", "Rindergulasch Jäger Art");
    const { of, open } = decide(
      [t],
      [known("1565", "Schweinegulasch Jäger Art", "K1")]
    );
    expect(open).toEqual([]);
    expect(of(t)).toEqual({
      dishKey: newDishKey(t),
      source: "neu",
      similarity: null,
      matched: null,
    });
  });

  test("4: a soup is compared with all soups, across ids", () => {
    const soup: KnownText = {
      ...text("1615", "Tagessuppe", "Tomatensuppe mit Mozzarella"),
      dishKey: "SOUP",
    };
    const t = text("1737", "Tagesuppe", "Tomatensuppe mit Mozarella");
    const { of } = decide([t], [soup]);
    expect(of(t)).toMatchObject({ dishKey: "SOUP", source: "tippfehler" });
  });

  test("the same name under another id is not merged", () => {
    // Gericht 1 bringt „Tomatensuppe“, die es schon unter Gericht 2 gibt
    const t = text("1", "Tomatensuppe");
    const { of } = decide(
      [t],
      [known("1", "Rindgulasch", "K1"), known("2", "Tomatensuppe", "K2")]
    );
    expect(of(t)).toMatchObject({ source: "neu", dishKey: newDishKey(t) });
  });

  test("a new dish under a known id gets a new key", () => {
    const t = text("1", "Fischfilet");
    const { of } = decide([t], [known("1", "Rindgulasch", "K1")]);
    expect(of(t)).toMatchObject({ source: "neu", dishKey: newDishKey(t) });
  });

  test("the most similar known text wins", () => {
    const t = text("1", "Gnocchipfanne mit Gemüsse");
    const { of } = decide(
      [t],
      [
        known("1", "Gnocchipfanne mit Gemüs", "FAR"),
        known("1", "Gnocchipfanne mit Gemüse", "NEAR"),
      ]
    );
    expect(of(t)).toMatchObject({ dishKey: "NEAR", source: "tippfehler" });
  });

  test("texts decided in this run count for the following ones", () => {
    const first = text("9", "Qiunoa-Bowl mit Erbsen");
    const second = text("9", "Quinoa-Bowl mit Erbsen");
    const { of } = decide([first, second], []);
    expect(of(first)).toMatchObject({ source: "neu" });
    expect(of(second)).toMatchObject({
      source: "tippfehler",
      dishKey: of(first)?.dishKey,
    });
  });

  test("gray zone goes to the AI with the closest candidates", () => {
    const t = text("725", "Pilzragout mit Spätzle");
    const { of, open } = decide(
      [t],
      [known("725", "Waldpilzragout mit Spätzle", "K1")]
    );
    expect(of(t)).toBeUndefined();
    expect(open).toMatchObject([
      { id: dishTextId(t), candidates: [{ dishKey: "K1" }] },
    ]);
  });
});

describe("resolveOpenCases", () => {
  const t = text("725", "Pilzragout mit Spätzle");
  const { open } = matchDishTexts(
    [t],
    [known("725", "Waldpilzragout mit Spätzle", "K1")]
  );

  test("the AI's answer decides", () => {
    const decisions = resolveOpenCases(open, new Map([[dishTextId(t), "K1"]]));
    expect(decisions.get(dishTextId(t))).toMatchObject({
      dishKey: "K1",
      source: "ki",
      matched: "Waldpilzragout mit Spätzle",
    });
  });

  test("no answer, null or an unknown key: a new dish", () => {
    for (const answers of [
      new Map(),
      new Map([[dishTextId(t), null]]),
      new Map([[dishTextId(t), "made-up"]]),
    ]) {
      expect(resolveOpenCases(open, answers).get(dishTextId(t))).toMatchObject({
        source: "neu",
        dishKey: newDishKey(t),
      });
    }
  });
});
