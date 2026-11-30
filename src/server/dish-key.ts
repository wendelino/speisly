import { createHash } from "node:crypto";

/**
 * Gerichtsschlüssel: welche Bewertungen zusammengehören (docs/datenpipeline.md,
 * „Bewertungen am Text“). Steht an jeder Ausgabe (`mensa_meal.dish_key`) und
 * an jeder Bewertung (`meal_rating.dish_key`, Text zum Zeitpunkt der
 * Bewertung bzw. nach Korrektur durch den Sync).
 *
 * - normales Gericht: Gericht (`meal_id`) + Name. Beilagen-Varianten im
 *   Untertitel bleiben zusammen, ein anderes Gericht unter derselben
 *   Quell-ID („Spaghetti“ → „Tomatensuppe“) bekommt einen eigenen Schlüssel.
 * - Sammelname (`GENERIC_NAMES`, z. B. „Tagessuppe“): Name + Untertitel ohne
 *   Gericht. Dieselbe Suppe unter verschiedenen Quell-IDs gehört zusammen,
 *   verschiedene Suppen unter einer ID nicht. Ohne Untertitel wie ein
 *   normales Gericht.
 *
 * Die temporäre SQL-Funktion `speisly_dish_key(meal_id, name, subtitle)`
 * (nur in Migration 0018) rechnet genauso; dish-key.test.ts prüft beides.
 * Ändert sich die Regel, beide anpassen und die Schlüssel per Migration neu
 * berechnen (der Text steht an Ausgabe und Bewertung).
 */

/** Sammelnamen, normalisiert (siehe `normalizeDishText`) */
export const GENERIC_NAMES = new Set([
  "tagessuppe",
  "dessertteller",
  "pizzanachtagesangebot",
]);

const UMLAUTS: [RegExp, string][] = [
  [/Ä/g, "ae"],
  [/Ö/g, "oe"],
  [/Ü/g, "ue"],
  [/ä/g, "ae"],
  [/ö/g, "oe"],
  [/ü/g, "ue"],
  [/ß/g, "ss"],
];

/**
 * Text ohne Marker (`[15]`), Satzzeichen, Leerzeichen und Groß-/Kleinschreibung,
 * nur ASCII-Buchstaben und Ziffern (Umlaute ausgeschrieben, andere Zeichen
 * entfallen). Nur ASCII, damit Postgres unabhängig von der Locale dasselbe
 * ergibt.
 */
export function normalizeDishText(text: string): string {
  let out = text.replace(/\[[^\]]*\]/g, "");
  for (const [pattern, replacement] of UMLAUTS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
}

/** Klartext des Schlüssels (vor dem Hash), z. B. für Tests und Debugging */
export function dishKeySource({
  mealId,
  name,
  subtitle,
}: {
  mealId: string;
  name: string;
  subtitle: string;
}): string {
  const n = normalizeDishText(name);
  const s = normalizeDishText(subtitle);
  return GENERIC_NAMES.has(n) && s ? `text:${n}:${s}` : `meal:${mealId}:${n}`;
}

/** Gerichtsschlüssel (md5, 32 Zeichen wie die IDs) */
export function dishKey(serving: {
  mealId: string;
  name: string;
  subtitle: string;
}): string {
  return createHash("md5").update(dishKeySource(serving)).digest("hex");
}
