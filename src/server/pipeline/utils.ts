import { saveApiResponse } from "../api-responses";
import { MEAL_SRC_ID_MAPPINGS } from "./types";

/**
 * Holt JSON von einer URL. Jede Antwort wird roh gespeichert
 * (`api_response`), auch Fehlerstatus und ungültiges JSON.
 */
export async function fetchJson<T>(url: string): Promise<T> {
  const start = performance.now();
  const response = await fetch(url);
  const body = await response.text();
  await saveApiResponse({
    url,
    status: response.status,
    durationMs: Math.round(performance.now() - start),
    body,
  });
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.statusText}`);
  }
  return JSON.parse(body) as T;
}

/** Name als URL-taugliches Kürzel (Slug der Mensa) */
export function toSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      // Umlaute und ß ausschreiben
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss")
      .replace(/\s+/g, "-")
      // in URLs reservierte oder unsichere Zeichen entfernen
      .replace(/[:/?#[\]@!$&'()*+,;=<>"{}|\\^~`]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
  );
}

/**
 * Quell-ID eines API-Gerichts; einige IDs werden zusammengelegt
 * (`MEAL_SRC_ID_MAPPINGS`)
 */
export function normalizeSrcId(foodId: number): string {
  return MEAL_SRC_ID_MAPPINGS[foodId] ?? String(foodId);
}
