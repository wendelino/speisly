import { expect, test } from "bun:test";
import { generateFlags } from "./meal-flags";

test("Wild und Lamm zählen als Fleisch, vegan nicht", () => {
  const flags = (...ingredients: string[]) =>
    generateFlags({ name: "Gulasch", subtitle: "", ingredients });
  expect(flags("49:Wild").containsMeat).toBe(true);
  expect(flags("56:Lamm").containsMeat).toBe(true);
  expect(flags("52:vegan", "A:Gluten").containsMeat).toBeUndefined();
});
