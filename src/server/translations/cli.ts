import { isLocale } from "@/i18n/locales";
import type { BatchResult, Translate, TranslationRow } from "./ai";
import { planJobs, translateMissing } from "./run";
import {
  existingPairs,
  loadSourceTexts,
  type StockText,
  saveTranslations,
} from "./store";
import { hashOf, TARGET_LOCALES } from "./text";

/**
 * Ablauf von scripts/translate-dishes.ts, ohne Argument-Parsing und
 * Prozess, damit er sich mit gefälschter KI testen lässt (cli.test.ts).
 *
 * Ohne Angabe übersetzt er nur `DEFAULT_LIMIT` Texte (die neuesten), damit
 * man das Ergebnis erst ansehen kann. Mehr nur mit `--limit` oder `--all`.
 */

/** Texte je Lauf ohne `--limit`/`--all` */
export const DEFAULT_LIMIT = 5;

export type CliOptions = {
  /** Sprachcodes (`--locale en,fr`), sonst alle außer Deutsch */
  locales?: string[];
  /** `--limit` als Text, wie er auf der Kommandozeile steht */
  limit?: string;
  /** `--all`: den ganzen Bestand */
  all?: boolean;
  /** `--dry-run`: übersetzen und zeigen, nichts schreiben */
  dryRun?: boolean;
};

export type CliDeps = {
  translate: Translate | null;
  model: string;
  loadTexts?: () => Promise<StockText[]>;
  existing?: (hashes: string[]) => Promise<Set<string>>;
  save?: (rows: BatchResult["rows"]) => Promise<void>;
  /** Fortschritt und Fehler (stderr) */
  log?: (...parts: unknown[]) => void;
  /** Ergebnis (stdout) */
  print?: (line: string) => void;
};

/** Liefert den Exit-Code (0 ok, 1 falscher Aufruf, 2 Pakete gescheitert) */
export async function runTranslateCli(
  options: CliOptions,
  {
    translate,
    model,
    loadTexts = loadSourceTexts,
    existing = existingPairs,
    save = saveTranslations,
    log = (...parts) => console.error("[translate]", ...parts),
    print = (line) => console.log(line),
  }: CliDeps
): Promise<number> {
  if (!translate) {
    log("AI_API_URL und AI_API_TOKEN fehlen");
    return 1;
  }
  const codes = options.locales?.length ? options.locales : [...TARGET_LOCALES];
  const unknown = codes.filter(
    (code) => !(isLocale(code) && TARGET_LOCALES.includes(code))
  );
  if (unknown.length > 0) {
    log(`unbekannte Sprache(n): ${unknown.join(", ")}`);
    return 1;
  }
  const locales = codes.filter(isLocale);
  if (options.all && options.limit !== undefined) {
    log("--all und --limit nicht zusammen");
    return 1;
  }
  const limit = options.all
    ? Number.POSITIVE_INFINITY
    : Number(options.limit ?? DEFAULT_LIMIT);
  if (!(options.all || (Number.isInteger(limit) && limit > 0))) {
    log("--limit muss eine positive ganze Zahl sein");
    return 1;
  }

  const texts = await loadTexts();
  const jobs = await planJobs(texts, { locales, existing });
  const open = jobs.reduce((sum, job) => sum + job.texts.length, 0);
  log(
    `${texts.length} Texte im Bestand, ${open} mit fehlenden Übersetzungen (Modell ${model})`
  );
  if (open === 0) {
    log("nichts zu tun");
    return 0;
  }
  log(
    options.all
      ? `übersetze alle ${open} Texte`
      : `übersetze ${Math.min(limit, open)} von ${open} Texten (neueste zuerst; mehr mit --limit <n> oder --all)`
  );

  const written: TranslationRow[] = [];
  const started = performance.now();
  const result = await translateMissing(
    texts,
    {
      translate,
      locales,
      existing,
      save: async (rows) => {
        written.push(...rows);
        if (!options.dryRun) {
          await save(rows);
        }
      },
      onBatch: (done, total) => {
        const seconds = Math.round((performance.now() - started) / 1000);
        log(`Paket ${done}/${total} (${seconds} s)`);
      },
    },
    limit
  );

  printResults(texts, written, print);
  for (const { job, error } of result.failed) {
    log(
      `Paket fehlgeschlagen (${job.texts.length} Texte, ${job.locales.join(",")}):`,
      error instanceof Error ? error.message : error,
      job.texts.map((text) => text.name)
    );
  }
  for (const entry of result.rejected) {
    log(`verworfen ${entry.locale} „${entry.text.name}“: ${entry.reason}`);
  }
  log(
    `${options.dryRun ? "Probelauf, nichts geschrieben" : "fertig"}: ${result.rows} Übersetzungen für ${result.translated.size} Texte, ${result.rejected.length} verworfen, ${result.failed.length} Pakete fehlgeschlagen`
  );
  if (!options.dryRun && result.rows > 0) {
    log("Server bzw. Container neu starten, damit die Seiten neu rendern");
  }
  return result.failed.length > 0 ? 2 : 0;
}

/** Je übersetztem Text alle Sprachen und wo man ihn ansehen kann */
function printResults(
  texts: StockText[],
  rows: TranslationRow[],
  print: (line: string) => void
) {
  const byHash = new Map<string, TranslationRow[]>();
  for (const row of rows) {
    byHash.set(row.sourceHash, [...(byHash.get(row.sourceHash) ?? []), row]);
  }
  const shown = new Set<string>();
  for (const text of texts) {
    const hash = hashOf(text);
    const translated = byHash.get(hash);
    if (!translated || shown.has(hash)) {
      continue;
    }
    shown.add(hash);
    const label = (row: { name: string; subtitle: string }) =>
      row.subtitle ? `${row.name} | ${row.subtitle}` : row.name;
    print("");
    print(`${text.kind === "extra" ? "Beilage" : "Gericht"}: ${label(text)}`);
    print(
      `  zuletzt ${text.lastServed} · /admin/meal/${text.mealId} · /en/day/${text.lastServed}`
    );
    for (const row of translated) {
      print(`  ${row.locale}: ${label(row)}`);
    }
  }
}
