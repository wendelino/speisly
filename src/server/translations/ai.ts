import type { Locale } from "@/i18n/locales";
import { type AiConfig, chatCompletion, parseJsonObject } from "../ai-chat";
import { hashOf, type SourceText } from "./text";

/**
 * Übersetzt Gerichtstexte per Sprachmodell (OpenAI-kompatibel, derselbe
 * Zugang wie die Zuordnung in pipeline/dish/ai.ts). Ein Aufruf übersetzt
 * ein Paket Texte in alle angefragten Sprachen auf einmal: weniger Aufrufe,
 * und die Sprachen bleiben je Gericht einheitlich.
 *
 * Gesendet werden nur Gerichtsnamen, keine Nutzerdaten.
 */

/** Texte je Aufruf (Antwort: Texte × Sprachen, ~4k Tokens bei 8 Sprachen) */
export const BATCH_SIZE = 20;
/** großzügig: die Antwort ist lang, kleine Modelle brauchen dafür eine Weile */
const TIMEOUT_MS = 180_000;

export type TranslationRow = {
  sourceHash: string;
  locale: Locale;
  kind: SourceText["kind"];
  name: string;
  subtitle: string;
  model: string;
};

/** Ergebnis eines Pakets: gültige Übersetzungen und verworfene (mit Grund) */
export type BatchResult = {
  rows: TranslationRow[];
  rejected: { text: SourceText; locale: Locale; reason: string }[];
};

/** Ein Paket übersetzen; wirft bei HTTP-Fehler, Timeout oder ohne JSON */
export type Translate = (
  texts: SourceText[],
  locales: readonly Locale[]
) => Promise<BatchResult>;

const LANGUAGE_NAMES: Record<Locale, string> = {
  de: "Deutsch",
  en: "Englisch (britisch)",
  es: "Spanisch",
  fr: "Französisch",
  it: "Italienisch",
  tr: "Türkisch",
  uk: "Ukrainisch",
  ar: "Hocharabisch",
  zh: "Chinesisch (vereinfacht)",
};

export const SYSTEM_PROMPT = `Du übersetzt Gerichtsnamen einer deutschen Uni-Mensa für einen Speiseplan. Kurz, appetitlich, wie auf einer Speisekarte. Keine Erklärungen.

Regeln:
- Jeder Text hat einen Namen und einen Untertitel. Übersetze den Namen nach „name“ und den Untertitel nach „subtitle“, nichts zwischen beiden verschieben. Ein leerer Untertitel bleibt leer. Texte ohne Untertitel sind oft Beilagen.
- Beginnt der Untertitel mit „dazu“ oder „mit“, hängt er sprachlich am Namen: in der Zielsprache natürlich formulieren (z. B. Englisch „with …“ oder „served with …“). Sonst den Untertitel einfach übersetzen, ohne „mit“ oder „served with“ zu ergänzen.
- Eigennamen und etablierte Gerichtsnamen bleiben oder werden nur transkribiert (in Arabisch, Chinesisch und Ukrainisch in die jeweilige Schrift): Soljanka, Currywurst, Spätzle, Maultaschen, Schnitzel, Chili sin Carne, Bami Goreng, Tikka Masala. Nichts ergänzen, nichts erfinden, nichts weglassen.
- Fleischart, Fisch, vegan und vegetarisch exakt übertragen: Schwein, Rind, Kalb, Geflügel, Huhn, Pute, Lamm, Wild, Fisch, Gelatine, Alkohol, Wein. Das ist wichtig für religiöse Speisevorschriften und Allergien.
- Angaben in eckigen Klammern (z. B. [15]) und Zahlen unverändert übernehmen.
- Arabisch: Hocharabisch, nur arabische Schrift (bekannte Abkürzungen wie BBQ dürfen bleiben). Chinesisch: nur vereinfachte Schriftzeichen. Ukrainisch: Ukrainisch, kein Russisch, nur kyrillische Schrift. Keine Wörter aus anderen Sprachen stehen lassen.

Antworte ausschließlich mit JSON in dieser Form:
{"t":[{"id":"<id des Texts>","<Sprachcode>":{"name":"…","subtitle":"…"}}]}`;

/** Strukturierte Antwort: je Text die ID und je Sprache Name + Untertitel */
export function responseFormat(locales: readonly Locale[]) {
  const translation = {
    type: "object",
    properties: { name: { type: "string" }, subtitle: { type: "string" } },
    required: ["name", "subtitle"],
    additionalProperties: false,
  };
  return {
    type: "json_schema",
    json_schema: {
      name: "uebersetzungen",
      strict: true,
      schema: {
        type: "object",
        properties: {
          t: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                ...Object.fromEntries(
                  locales.map((locale) => [locale, translation])
                ),
              },
              required: ["id", ...locales],
              additionalProperties: false,
            },
          },
        },
        required: ["t"],
        additionalProperties: false,
      },
    },
  };
}

/** Nachricht an das Modell: Texte nummeriert, dazu die Sprachen */
export function buildPrompt(
  texts: SourceText[],
  locales: readonly Locale[]
): string {
  return JSON.stringify({
    sprachen: Object.fromEntries(
      locales.map((locale) => [locale, LANGUAGE_NAMES[locale]])
    ),
    texte: texts.map((text, i) => ({
      id: String(i + 1),
      name: text.name,
      untertitel: text.subtitle,
    })),
  });
}

const BRACKETS = /\[[^\]]*\]/g;
const MAX_LENGTH = 255;

const SCRIPTS = {
  Arabic: /\p{Script=Arabic}/u,
  Han: /\p{Script=Han}/u,
  Cyrillic: /\p{Script=Cyrillic}/u,
} as const;
type Script = keyof typeof SCRIPTS;
/** Schrift, die eine Übersetzung enthalten muss (sonst falsche Sprache) */
const OWN_SCRIPT: Partial<Record<Locale, Script>> = {
  ar: "Arabic",
  zh: "Han",
  uk: "Cyrillic",
};
/**
 * Wort aus Kleinbuchstaben in lateinischer Schrift: in Arabisch,
 * Chinesisch und Ukrainisch ein stehen gebliebenes Wort („plum“).
 * Abkürzungen wie BBQ sind groß geschrieben und bleiben erlaubt.
 */
const LATIN_WORD = /(?<![\p{L}])[a-zäöüß]{3,}/u;
/**
 * Prüft eine Übersetzung; liefert den Grund, wenn sie verworfen wird.
 * Verworfene Texte versucht der nächste Lauf erneut.
 */
export function rejectReason(
  text: SourceText,
  locale: Locale,
  translated: { name: string; subtitle: string }
): string | null {
  const { name, subtitle } = translated;
  if (!name.trim()) {
    return "empty name";
  }
  if (name.length > MAX_LENGTH || subtitle.length > MAX_LENGTH) {
    return "too long";
  }
  const all = `${name} ${subtitle}`;
  for (const code of `${text.name} ${text.subtitle}`.match(BRACKETS) ?? []) {
    if (!all.includes(code)) {
      return `lost ${code}`;
    }
  }
  const own = OWN_SCRIPT[locale];
  if (own && !SCRIPTS[own].test(all)) {
    return "wrong script";
  }
  for (const [script, pattern] of Object.entries(SCRIPTS)) {
    if (script !== own && pattern.test(all)) {
      return `mixed script (${script})`;
    }
  }
  if (own && LATIN_WORD.test(all)) {
    return "latin word left";
  }
  return null;
}

/**
 * Liest die Antwort des Modells. Fehlende oder ungültige Einträge landen in
 * `rejected`. Wirft, wenn gar kein JSON mit `t` darin steht.
 */
export function parseTranslations(
  content: string,
  texts: SourceText[],
  locales: readonly Locale[],
  model: string
): BatchResult {
  const parsed = parseJsonObject(content);
  const list =
    parsed && typeof parsed === "object" && "t" in parsed ? parsed.t : null;
  if (!Array.isArray(list)) {
    throw new Error("AI answer without `t`");
  }
  const byId = new Map<string, Record<string, unknown>>();
  for (const entry of list) {
    if (entry && typeof entry === "object" && typeof entry.id === "string") {
      byId.set(entry.id, entry);
    }
  }

  const result: BatchResult = { rows: [], rejected: [] };
  for (const [i, text] of texts.entries()) {
    const entry = byId.get(String(i + 1));
    for (const locale of locales) {
      const value = entry?.[locale] as
        | { name?: unknown; subtitle?: unknown }
        | undefined;
      if (typeof value?.name !== "string") {
        result.rejected.push({ text, locale, reason: "missing" });
        continue;
      }
      const translated = {
        name: value.name.trim(),
        // ohne Untertitel im Original auch keiner in der Übersetzung
        subtitle:
          text.subtitle && typeof value.subtitle === "string"
            ? value.subtitle.trim()
            : "",
      };
      const reason = rejectReason(text, locale, translated);
      if (reason) {
        result.rejected.push({ text, locale, reason });
        continue;
      }
      result.rows.push({
        sourceHash: hashOf(text),
        locale,
        kind: text.kind,
        ...translated,
        model,
      });
    }
  }
  return result;
}

export function createTranslate(config: AiConfig): Translate {
  return async (texts, locales) => {
    const content = await chatCompletion(config, {
      system: SYSTEM_PROMPT,
      user: buildPrompt(texts, locales),
      responseFormat: responseFormat(locales),
      timeoutMs: TIMEOUT_MS,
    });
    return parseTranslations(content, texts, locales, config.model);
  };
}
