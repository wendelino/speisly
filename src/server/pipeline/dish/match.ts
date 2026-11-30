import { newDishKey } from "./key";
import { compareDishTexts, isTypo } from "./similarity";
import { type DishText, dishTextId } from "./text";

/**
 * Ordnet neue Texte bekannten Gerichtsschlüsseln zu, rein im Speicher
 * (Stufen 1 und 2, Stufe 3 bereitet es vor):
 *
 * 1. exakt: Der normalisierte Text ist im Scope schon bekannt.
 * 2. Tippfehler: ähnlich genug zu einem bekannten Text (similarity.ts,
 *    `isTypo`), dann dessen Schlüssel; der ähnlichste gewinnt, bei
 *    Gleichstand der ältere.
 * 3. Graubereich: Ähnlichkeit ab `AI_MIN_SIMILARITY` ohne Wächterwort-
 *    Konflikt. Diese Fälle entscheidet die KI (ai.ts), siehe
 *    `resolveOpenCases`.
 *
 * Sonst bekommt der Text einen neuen Schlüssel. Texte werden der Reihe nach
 * entschieden; was in diesem Lauf entschieden ist, zählt für die folgenden
 * als bekannt (zwei neue Schreibweisen in derselben Woche landen zusammen).
 */

/** Ab dieser Ähnlichkeit fragt der Sync die KI (darunter: neues Gericht) */
export const AI_MIN_SIMILARITY = 0.75;
/** So viele bekannte Texte bekommt die KI je Fall höchstens zur Auswahl */
export const AI_MAX_CANDIDATES = 3;

/** Text mit Schlüssel, aus `dish_text` oder in diesem Lauf entschieden */
export type KnownText = DishText & { dishKey: string };

/** Wie ein Text zu seinem Schlüssel kam (gespeichert in `dish_text.source`) */
export type DecisionSource = "exakt" | "tippfehler" | "ki" | "neu";

export type Decision = {
  dishKey: string;
  source: DecisionSource;
  /** Ähnlichkeit zum Text, dessen Schlüssel übernommen wurde */
  similarity: number | null;
  /** dieser Text (Original) */
  matched: string | null;
};

export type Candidate = KnownText & { similarity: number };

/** Fall für die KI: neuer Text und die ähnlichsten bekannten */
export type OpenCase = { id: string; text: DishText; candidates: Candidate[] };

export type MatchResult = {
  /** je `dishTextId` */
  decisions: Map<string, Decision>;
  open: OpenCase[];
};

export function matchDishTexts(
  pending: DishText[],
  known: KnownText[]
): MatchResult {
  const pool = new Map<string, KnownText[]>();
  const remember = (entry: KnownText) => {
    const list = pool.get(entry.scope) ?? [];
    list.push(entry);
    pool.set(entry.scope, list);
  };
  for (const entry of known) {
    remember(entry);
  }

  const decisions = new Map<string, Decision>();
  const open: OpenCase[] = [];
  const seen = new Set<string>();
  for (const text of pending) {
    const id = dishTextId(text);
    if (seen.has(id)) {
      continue;
    }
    seen.add(id);
    const candidates = pool.get(text.scope) ?? [];

    const exact = candidates.find((c) => c.text === text.text);
    if (exact) {
      decisions.set(id, {
        dishKey: exact.dishKey,
        source: "exakt",
        similarity: 1,
        matched: exact.label,
      });
      continue;
    }

    let typo: Candidate | null = null;
    const gray: Candidate[] = [];
    for (const candidate of candidates) {
      const comparison = compareDishTexts(text.text, candidate.text);
      const scored = { ...candidate, similarity: comparison.similarity };
      if (isTypo(comparison)) {
        if (!typo || scored.similarity > typo.similarity) {
          typo = scored;
        }
      } else if (
        !comparison.guardConflict &&
        comparison.similarity >= AI_MIN_SIMILARITY
      ) {
        gray.push(scored);
      }
    }

    if (typo) {
      decisions.set(id, {
        dishKey: typo.dishKey,
        source: "tippfehler",
        similarity: typo.similarity,
        matched: typo.label,
      });
      remember({ ...text, dishKey: typo.dishKey });
    } else if (gray.length > 0) {
      open.push({
        id,
        text,
        candidates: gray
          .sort((a, b) => b.similarity - a.similarity)
          .slice(0, AI_MAX_CANDIDATES),
      });
    } else {
      const decision = newDecision(text);
      decisions.set(id, decision);
      remember({ ...text, dishKey: decision.dishKey });
    }
  }
  return { decisions, open };
}

/**
 * Entscheidet die offenen Fälle mit den Antworten der KI (`answers`: je Fall
 * der Schlüssel des gleichen Kandidaten, null = anderes Gericht). Fehlt eine
 * Antwort (KI aus oder gescheitert) oder nennt sie keinen der Kandidaten,
 * wird es ein neues Gericht.
 */
export function resolveOpenCases(
  open: OpenCase[],
  answers: Map<string, string | null>
): Map<string, Decision> {
  const decisions = new Map<string, Decision>();
  for (const { id, text, candidates } of open) {
    const key = answers.get(id);
    const same = candidates.find((c) => c.dishKey === key);
    decisions.set(
      id,
      same
        ? {
            dishKey: same.dishKey,
            source: "ki",
            similarity: same.similarity,
            matched: same.label,
          }
        : newDecision(text)
    );
  }
  return decisions;
}

function newDecision(text: DishText): Decision {
  return {
    dishKey: newDishKey(text),
    source: "neu",
    similarity: null,
    matched: null,
  };
}
