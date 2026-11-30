/**
 * Wie ähnlich sich zwei normalisierte Gerichtstexte sind (text.ts,
 * `normalizeDishText`). Grundlage der Tippfehler-Erkennung in match.ts.
 */

/** Ab dieser Ähnlichkeit kann ein Text ein Tippfehler eines anderen sein */
export const TYPO_MIN_SIMILARITY = 0.9;
/** Höchstens so viele Änderungen gelten als Tippfehler (schützt lange Namen) */
export const TYPO_MAX_EDITS = 2;

/**
 * Wörter, die ein Gericht ausmachen: Steht eines nur in einem der beiden
 * Texte, sind sie nie ein Tippfehler voneinander („Rindgulasch“ /
 * „Rindsgulasch“ ja, „Lachsfilet“ / „Lauchfilet“ nie). Normalisiert
 * (Umlaute ausgeschrieben), verglichen als Teilstring.
 */
export const GUARD_WORDS = [
  "rind",
  "kalb",
  "schwein",
  "haehnchen",
  "huhn",
  "huehner",
  "pute",
  "lamm",
  "wild",
  "ente",
  "gans",
  "fisch",
  "lachs",
  "thunfisch",
  "kabeljau",
  "forelle",
  "garnele",
  "shrimp",
  "soja",
  "tofu",
  "seitan",
  "vegan",
  "vegetarisch",
] as const;

/**
 * Editierabstand (Optimal String Alignment): Einfügen, Löschen, Ersetzen und
 * Vertauschen zweier benachbarter Zeichen kosten je 1 („qiunoa“ → „quinoa“: 1).
 */
export function editDistance(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  // drei Zeilen der Matrix genügen (vorletzte für das Vertauschen)
  let beforePrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, beforePrev[j - 2] + 1);
      }
      row.push(value);
    }
    beforePrev = prev;
    prev = row;
  }
  return prev[b.length];
}

export type Comparison = {
  /** 1 − Abstand / Länge des längeren Texts (0 … 1) */
  similarity: number;
  edits: number;
  /**
   * ein Wort aus `GUARD_WORDS` steht nur in einem der Texte, oder die Zahlen
   * unterscheiden sich („3er-Sushi“ / „5er-Sushi“)
   */
  guardConflict: boolean;
};

const numbersOf = (text: string) => text.match(/\d+/g)?.join(",") ?? "";

export function compareDishTexts(a: string, b: string): Comparison {
  const edits = editDistance(a, b);
  const longest = Math.max(a.length, b.length);
  return {
    similarity: longest === 0 ? 1 : 1 - edits / longest,
    edits,
    guardConflict:
      numbersOf(a) !== numbersOf(b) ||
      GUARD_WORDS.some((word) => a.includes(word) !== b.includes(word)),
  };
}

/** Nur ein Tippfehler: sehr ähnlich, wenige Änderungen, Wächterwörter und Zahlen gleich */
export function isTypo({ similarity, edits, guardConflict }: Comparison) {
  return (
    !guardConflict &&
    similarity >= TYPO_MIN_SIMILARITY &&
    edits <= TYPO_MAX_EDITS
  );
}
