import { createHash } from "node:crypto";
import { type DishText, dishTextOf } from "./text";

/**
 * Gerichtsschlüssel: welche Ausgaben, Bewertungen und Favoriten
 * zusammengehören (docs/datenpipeline.md, „Gerichtsschlüssel“). Steht an
 * jeder Ausgabe (`mensa_meal.dish_key`) und jeder Bewertung
 * (`meal_rating.dish_key`).
 *
 * Welcher Text zu welchem Schlüssel gehört, entscheidet der Sync einmal je
 * Text und speichert es in `dish_text` (./index.ts). Nur für einen Text, der
 * zu keinem bekannten passt, entsteht hier ein neuer Schlüssel: md5 von Scope
 * und Text, wie in Migration 0018 (`meal:<id>:<name>` bzw.
 * `text:<sammelname>:<untertitel>`).
 */
export function newDishKey({ scope, text }: Pick<DishText, "scope" | "text">) {
  return createHash("md5").update(`${scope}:${text}`).digest("hex");
}

/**
 * Schlüssel, den eine Ausgabe ohne frühere Entscheidung bekäme (Seed, Tests).
 * Der Sync fragt stattdessen `dish_text`.
 */
export function dishKey(serving: {
  mealId: string;
  name: string;
  subtitle: string;
}): string {
  return newDishKey(dishTextOf(serving));
}
