import { AI_API_TOKEN, AI_API_URL, AI_MODEL } from "astro:env/server";
import { logError } from "../../log";
import type { OpenCase } from "./match";
import { dishTextOf } from "./text";

/**
 * Stufe 3 der Zuordnung (match.ts): Ein Sprachmodell entscheidet Fälle im
 * Graubereich („Waldpilzragout“ / „Pilzragout mit Spätzle“). Ein Aufruf je
 * Sync-Lauf und `BATCH_SIZE` Fälle, über eine OpenAI-kompatible API
 * (`POST …/chat/completions`). Ohne `AI_API_URL` und `AI_API_TOKEN` aus.
 *
 * Gesendet werden nur Gerichtsnamen, keine Nutzerdaten.
 */

/** Antwort je Fall: Schlüssel des gleichen Kandidaten oder null */
export type AiAnswers = Map<string, string | null>;
export type AiJudge = (cases: OpenCase[]) => Promise<AiAnswers>;

const BATCH_SIZE = 20;
const TIMEOUT_MS = 60_000;

const SYSTEM_PROMPT = `Du prüfst Gerichtsnamen aus dem Speiseplan einer Mensa.
Für jeden Fall entscheidest du, ob der neue Text dasselbe Gericht bezeichnet wie einer der Kandidaten.

Dasselbe Gericht: andere Schreibweise, Tippfehler, andere Beilage oder Garnitur, ausführlichere Beschreibung.
Ein anderes Gericht: andere Hauptzutat, andere Fleisch- oder Fischart, vegan oder vegetarisch statt mit Fleisch (oder umgekehrt), eine andere Zubereitung, die das Gericht verändert.
Im Zweifel: anderes Gericht.

Antworte ausschließlich mit JSON in dieser Form:
{"antworten":[{"id":"<id des Falls>","kandidat":<Nummer des gleichen Kandidaten oder null>}]}`;

/**
 * Strukturierte Ausgabe per JSON-Schema. `json_object` lehnen manche
 * Anbieter inzwischen ab (Infomaniak: „no longer supported“), `json_schema`
 * können alle OpenAI-kompatiblen APIs.
 */
export const RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "antworten",
    strict: true,
    schema: {
      type: "object",
      properties: {
        antworten: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              kandidat: { type: ["integer", "null"] },
            },
            required: ["id", "kandidat"],
            additionalProperties: false,
          },
        },
      },
      required: ["antworten"],
      additionalProperties: false,
    },
  },
} as const;

type Config = {
  url: string;
  token: string;
  model: string;
  /** zum Testen austauschbar */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
};

const TRAILING_SLASHES = /\/+$/;

/** `AI_API_URL` als Basis (`…/v1`) oder schon mit `/chat/completions` */
export function completionsUrl(url: string): string {
  const base = url.replace(TRAILING_SLASHES, "");
  return base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
}

/**
 * Nachricht an das Modell: Fälle und Kandidaten nummeriert (die Fall-Nummer
 * ist die Position in `cases`, nicht die interne ID)
 */
export function buildPrompt(cases: OpenCase[]): string {
  return JSON.stringify({
    faelle: cases.map((c, i) => ({
      id: String(i + 1),
      neu: c.text.label,
      kandidaten: c.candidates.map((candidate, n) => ({
        nummer: n + 1,
        text: candidate.label,
      })),
    })),
  });
}

/**
 * Liest die Antwort des Modells. Ungültige oder unbekannte Einträge fallen
 * weg (der Fall wird dann ein neues Gericht). Wirft, wenn gar kein JSON
 * darin steht.
 */
export function parseAnswers(content: string, cases: OpenCase[]): AiAnswers {
  const json = content.slice(
    content.indexOf("{"),
    content.lastIndexOf("}") + 1
  );
  const parsed: unknown = JSON.parse(json);
  const list =
    parsed && typeof parsed === "object" && "antworten" in parsed
      ? parsed.antworten
      : null;
  if (!Array.isArray(list)) {
    throw new Error("AI answer without `antworten`");
  }
  const answers: AiAnswers = new Map();
  for (const entry of list) {
    const openCase = cases[Number(entry?.id) - 1];
    if (!openCase) {
      continue;
    }
    const number = entry.kandidat;
    const candidate =
      typeof number === "number" ? openCase.candidates[number - 1] : undefined;
    answers.set(openCase.id, candidate?.dishKey ?? null);
  }
  return answers;
}

/** Ein Aufruf an das Modell; wirft bei HTTP-Fehler, Timeout oder ohne JSON */
async function ask(
  { url, token, model, fetch: fetchImpl = fetch }: Config,
  cases: OpenCase[]
): Promise<AiAnswers> {
  const response = await fetchImpl(completionsUrl(url), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: RESPONSE_FORMAT,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildPrompt(cases) },
      ],
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`AI API ${response.status}: ${await response.text()}`);
  }
  const body = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return parseAnswers(body.choices?.[0]?.message?.content ?? "", cases);
}

export function createAiJudge(config: Config): AiJudge {
  return async (cases) => {
    const answers: AiAnswers = new Map();
    for (let i = 0; i < cases.length; i += BATCH_SIZE) {
      const batch = cases.slice(i, i + BATCH_SIZE);
      try {
        for (const [id, key] of await ask(config, batch)) {
          answers.set(id, key);
        }
      } catch (error) {
        // Der Sync läuft weiter; die Fälle werden neue Gerichte
        logError({
          message: "AI dish matching failed",
          ctx: {
            model: config.model,
            cases: batch.map((c) => c.text.label),
            error,
          },
          source: "sync",
          level: "warn",
        });
      }
    }
    return answers;
  };
}

/** Testfall für den Knopf im Admin: eindeutig dasselbe Gericht */
const TEST_CASE: OpenCase = {
  id: "test",
  text: dishTextOf({
    mealId: "test",
    name: "Pilzragout mit Spätzle",
    subtitle: "",
  }),
  candidates: [
    {
      ...dishTextOf({
        mealId: "test",
        name: "Waldpilzragout mit Spätzle",
        subtitle: "",
      }),
      dishKey: "same",
      similarity: 0.8,
    },
    {
      ...dishTextOf({
        mealId: "test",
        name: "Rindergulasch mit Spätzle",
        subtitle: "",
      }),
      dishKey: "other",
      similarity: 0.5,
    },
  ],
};

export type AiTestResult =
  | { ok: true; ms: number; model: string; expected: boolean }
  | { ok: false; ms: number; model: string; error: string };

/**
 * Probeaufruf mit einem festen Fall: erreichbar, Token gültig, Antwort
 * lesbar? `expected`: das Modell hat den Fall richtig entschieden.
 */
export async function testAi(config: Config): Promise<AiTestResult> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  try {
    const answers = await ask(config, [TEST_CASE]);
    return {
      ok: true,
      ms: ms(),
      model: config.model,
      expected: answers.get(TEST_CASE.id) === "same",
    };
  } catch (error) {
    return {
      ok: false,
      ms: ms(),
      model: config.model,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/** Zugang aus der Umgebung; null, wenn nicht eingerichtet */
export const aiConfig: Config | null =
  AI_API_URL && AI_API_TOKEN
    ? { url: AI_API_URL, token: AI_API_TOKEN, model: AI_MODEL }
    : null;

/** KI aus der Umgebung; null, wenn nicht eingerichtet */
export const aiJudge: AiJudge | null = aiConfig
  ? createAiJudge(aiConfig)
  : null;
