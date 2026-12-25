import { compareDishTexts, isTypo } from "./similarity";

/**
 * Welcher Text einer Ausgabe über ihren Gerichtsschlüssel entscheidet und
 * womit er verglichen wird.
 *
 * - normales Gericht: der Name, verglichen nur mit früheren Namen desselben
 *   Gerichts (Scope `meal:<id>`). Beilagen im Untertitel zählen nicht.
 * - Sammelname (`GENERIC_NAMES`, z. B. „Tagessuppe“, auch mit Tippfehler):
 *   der Untertitel, verglichen mit allen Sorten dieses Sammelnamens über alle
 *   Gerichte (Scope `text:<sammelname>`). Ohne Untertitel wie ein normales
 *   Gericht.
 *
 * Die Scopes entsprechen dem Klartext der Schlüssel aus Migration 0018
 * (key.ts), deshalb passen die bestehenden Schlüssel ohne Umrechnung.
 */

/** Sammelnamen, normalisiert (siehe `normalizeDishText`) */
const GENERIC_NAMES = new Set([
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
 * ergibt (Migrationen 0018 und 0020, key.test.ts prüft das).
 */
export function normalizeDishText(text: string): string {
  let out = text.replace(/\[[^\]]*\]/g, "");
  for (const [pattern, replacement] of UMLAUTS) {
    out = out.replace(pattern, replacement);
  }
  return out.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
}

/**
 * Kennzeichnungen im Text der API: `[15]` und Code-Listen wie `(F,A1)` oder
 * `(15)`, samt Leerzeichen davor. Text in Klammern wie „(vegan)“ bleibt.
 */
const MARKERS =
  /\s*(?:\[[^\]]*\]|\((?:[A-Z]\d?|\d{1,4})(?:,\s*(?:[A-Z]\d?|\d{1,4}))*\))/g;
/** Komma am Ende: der Name endet oft mitten im Satz („Burger mit Salsa,“) */
const TRAILING_COMMAS = /\s*,[\s,]*$/;

/**
 * Text für Anzeige und Übersetzung: ohne Kennzeichnungen und Komma am Ende.
 * Ohne Treffer bleibt der Text unverändert (auch Leerzeichen), damit
 * gespeicherte Übersetzungen (Hash über den exakten Text) gültig bleiben.
 * Der Gerichtsschlüssel ändert sich nicht: `normalizeDishText` ignoriert
 * Marker und Satzzeichen ohnehin.
 */
export function cleanDishText(text: string): string {
  const cleaned = text.replace(MARKERS, "").replace(TRAILING_COMMAS, "");
  if (cleaned === text) {
    return text;
  }
  return cleaned
    .replace(/\s{2,}/g, " ")
    .replace(/\s+,/g, ",")
    .trim();
}

/** Beilagen bereinigt; reine Code-Listen wie `(A1,C,F)` entfallen, doppelte auch */
export function cleanExtras(extras: readonly string[]): string[] {
  return [...new Set(extras.map(cleanDishText).filter(Boolean))];
}

/** Sammelname, auch mit Tippfehler („Tagesuppe“); sonst null */
export function genericNameOf(normalizedName: string): string | null {
  if (GENERIC_NAMES.has(normalizedName)) {
    return normalizedName;
  }
  for (const generic of GENERIC_NAMES) {
    if (isTypo(compareDishTexts(normalizedName, generic))) {
      return generic;
    }
  }
  return null;
}

/** Spaltenlänge von `dish_text.text`; „ä“ → „ae“ kann den Text verlängern */
const MAX_TEXT = 255;

/** Text einer Ausgabe, wie er für den Gerichtsschlüssel zählt */
export type DishText = {
  /** `meal:<Gericht-ID>` oder `text:<Sammelname>` */
  scope: string;
  /** normalisiert */
  text: string;
  /** Original, z. B. für die KI: der Name bzw. beim Sammelnamen der Untertitel */
  label: string;
};

export function dishTextOf({
  mealId,
  name,
  subtitle,
}: {
  mealId: string;
  name: string;
  subtitle: string;
}): DishText {
  const normalizedName = normalizeDishText(name);
  const normalizedSubtitle = normalizeDishText(subtitle);
  const generic = normalizedSubtitle ? genericNameOf(normalizedName) : null;
  return generic
    ? {
        scope: `text:${generic}`,
        text: normalizedSubtitle.slice(0, MAX_TEXT),
        label: subtitle.trim(),
      }
    : {
        scope: `meal:${mealId}`,
        text: normalizedName.slice(0, MAX_TEXT),
        label: name.trim(),
      };
}

/** Eindeutige Kennung von Scope + Text (Map-Schlüssel) */
export function dishTextId({ scope, text }: Pick<DishText, "scope" | "text">) {
  return `${scope}\n${text}`;
}
