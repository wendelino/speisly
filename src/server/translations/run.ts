import type { Locale } from "@/i18n/locales";
import { BATCH_SIZE, type BatchResult, type Translate } from "./ai";
import { existingPairs, saveTranslations } from "./store";
import { hashOf, type SourceText, TARGET_LOCALES } from "./text";

/**
 * Übersetzt, was noch fehlt: Texte doppelt oder schon übersetzt fallen weg,
 * je Text nur die fehlenden Sprachen. Texte mit denselben fehlenden
 * Sprachen gehen gemeinsam in Pakete zu `BATCH_SIZE`. Ein kaputtes Paket
 * bricht nichts ab: Es landet in `failed` und wird beim nächsten Lauf
 * erneut versucht. Genutzt vom Script (scripts/translate-dishes.ts) und
 * vom Sync (./sync.ts).
 */

export type Job = { texts: SourceText[]; locales: readonly Locale[] };

export type RunResult = {
  /** Hashes, die neue Übersetzungen bekommen haben */
  translated: Set<string>;
  rows: number;
  rejected: BatchResult["rejected"];
  failed: { job: Job; error: unknown }[];
};

export type RunDeps = {
  translate: Translate;
  locales?: readonly Locale[];
  /** zum Testen austauschbar */
  existing?: (hashes: string[]) => Promise<Set<string>>;
  save?: (rows: BatchResult["rows"]) => Promise<void>;
  /** nach jedem Paket (Fortschritt im Script) */
  onBatch?: (done: number, total: number, job: Job) => void;
};

/** Fehlende Übersetzungen als Pakete, ohne etwas zu übersetzen */
export async function planJobs(
  texts: SourceText[],
  {
    locales = TARGET_LOCALES,
    existing = existingPairs,
  }: Pick<RunDeps, "locales" | "existing"> = {}
): Promise<Job[]> {
  const unique = new Map<string, SourceText>();
  for (const text of texts) {
    if (text.name.trim()) {
      unique.set(hashOf(text), text);
    }
  }
  const have = await existing([...unique.keys()]);

  // gleiche fehlende Sprachen → gemeinsame Pakete
  const groups = new Map<string, { locales: Locale[]; texts: SourceText[] }>();
  for (const [hash, text] of unique) {
    const missing = locales.filter((locale) => !have.has(`${hash}:${locale}`));
    if (missing.length === 0) {
      continue;
    }
    const key = missing.join(",");
    const group = groups.get(key) ?? { locales: missing, texts: [] };
    group.texts.push(text);
    groups.set(key, group);
  }

  const jobs: Job[] = [];
  for (const group of groups.values()) {
    for (let i = 0; i < group.texts.length; i += BATCH_SIZE) {
      jobs.push({
        texts: group.texts.slice(i, i + BATCH_SIZE),
        locales: group.locales,
      });
    }
  }
  return jobs;
}

/** Pakete bis zusammen höchstens `maxTexts` Texte (das letzte gekürzt) */
export function limitJobs(jobs: Job[], maxTexts: number): Job[] {
  const result: Job[] = [];
  let left = maxTexts;
  for (const job of jobs) {
    if (left <= 0) {
      break;
    }
    const texts = job.texts.slice(0, left);
    result.push({ ...job, texts });
    left -= texts.length;
  }
  return result;
}

export async function translateMissing(
  texts: SourceText[],
  { translate, locales, existing, save = saveTranslations, onBatch }: RunDeps,
  /** höchstens so viele Texte (Script: `--limit`) */
  maxTexts = Number.POSITIVE_INFINITY
): Promise<RunResult> {
  const jobs = limitJobs(
    await planJobs(texts, { locales, existing }),
    maxTexts
  );
  const result: RunResult = {
    translated: new Set(),
    rows: 0,
    rejected: [],
    failed: [],
  };
  for (const [i, job] of jobs.entries()) {
    try {
      const { rows, rejected } = await translate(job.texts, job.locales);
      if (rows.length > 0) {
        await save(rows);
      }
      result.rows += rows.length;
      result.rejected.push(...rejected);
      for (const row of rows) {
        result.translated.add(row.sourceHash);
      }
    } catch (error) {
      result.failed.push({ job, error });
    }
    onBatch?.(i + 1, jobs.length, job);
  }
  return result;
}
