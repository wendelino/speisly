/**
 * Übersetzt den Bestand an Gerichtstexten einmalig per KI
 * (docs/gerichte-uebersetzen.md). Neue Texte übersetzt danach der Sync.
 *
 *   bun --env-file=.env scripts/translate-dishes.ts [--locale en,fr] [--limit 100] [--dry-run]
 *
 * Braucht DATABASE_URL, AI_API_URL und AI_API_TOKEN (AI_MODEL optional).
 * Schon übersetzte Texte werden übersprungen: Das Script lässt sich
 * abbrechen und neu starten. Ein kaputtes Paket wird geloggt und beim
 * nächsten Lauf erneut versucht.
 *
 * `--limit`: höchstens so viele Texte übersetzen. `--dry-run`: nur zählen
 * und 5 Texte zur Probe übersetzen, nichts schreiben.
 *
 * Danach den Server neu starten (der Route Cache lebt im Prozess), gegen die
 * Produktions-DB also den Container neu starten.
 */
import "./lib/astro-env";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    locale: { type: "string" },
    limit: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

const { isLocale } = await import("../src/i18n/locales");
const { translate, translateConfig } = await import(
  "../src/server/translations"
);
const { planJobs, translateMissing } = await import(
  "../src/server/translations/run"
);
const { loadSourceTexts } = await import("../src/server/translations/store");
const { hashOf, TARGET_LOCALES } = await import(
  "../src/server/translations/text"
);

const log = (...parts: unknown[]) => console.error("[translate]", ...parts);

async function main(): Promise<number> {
  if (!(translate && translateConfig)) {
    log("AI_API_URL und AI_API_TOKEN fehlen");
    return 1;
  }
  const locales = args.locale
    ? args.locale.split(",").map((code) => code.trim())
    : [...TARGET_LOCALES];
  const unknown = locales.filter(
    (code) => !(isLocale(code) && TARGET_LOCALES.includes(code))
  );
  if (unknown.length > 0) {
    log(`unbekannte Sprache(n): ${unknown.join(", ")}`);
    return 1;
  }
  const targets = locales.filter(isLocale);
  const limit = args.limit ? Number(args.limit) : Number.POSITIVE_INFINITY;
  if (!(limit > 0)) {
    log("--limit muss eine positive Zahl sein");
    return 1;
  }

  const texts = await loadSourceTexts();
  const jobs = await planJobs(texts, { locales: targets });
  const perLocale = Object.fromEntries(
    targets.map((locale) => [
      locale,
      jobs
        .filter((job) => job.locales.includes(locale))
        .reduce((sum, job) => sum + job.texts.length, 0),
    ])
  );
  const open = new Set(jobs.flatMap((job) => job.texts)).size;
  log(
    `${texts.length} Texte im Bestand, ${open} mit fehlenden Übersetzungen, ${jobs.length} Aufrufe (Modell ${translateConfig.model})`
  );
  log("fehlend je Sprache:", perLocale);

  if (args["dry-run"]) {
    const sample = jobs[0];
    if (!sample) {
      log("nichts zu tun");
      return 0;
    }
    const started = performance.now();
    const { rows, rejected } = await translate(
      sample.texts.slice(0, 5),
      sample.locales
    );
    log(
      `Probe (${Math.round(performance.now() - started)} ms), nichts geschrieben:`
    );
    for (const text of sample.texts.slice(0, 5)) {
      console.log(
        `\n${text.name}${text.subtitle ? ` | ${text.subtitle}` : ""}`
      );
      for (const row of rows.filter((r) => r.sourceHash === hashOf(text))) {
        console.log(
          `  ${row.locale}: ${row.name}${row.subtitle ? ` | ${row.subtitle}` : ""}`
        );
      }
    }
    for (const entry of rejected) {
      log(`verworfen ${entry.locale} „${entry.text.name}“: ${entry.reason}`);
    }
    return 0;
  }

  const started = performance.now();
  const result = await translateMissing(
    texts,
    {
      translate,
      locales: targets,
      onBatch: (done, total) => {
        const seconds = Math.round((performance.now() - started) / 1000);
        log(`Paket ${done}/${total} (${seconds} s)`);
      },
    },
    limit
  );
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
    `fertig: ${result.rows} Übersetzungen für ${result.translated.size} Texte, ${result.rejected.length} verworfen, ${result.failed.length} Pakete fehlgeschlagen`
  );
  log("Server bzw. Container neu starten, damit die Seiten neu rendern");
  return result.failed.length > 0 ? 2 : 0;
}

const exitCode = await main();
const pool = (globalThis as { __speislyPool?: { end: () => Promise<void> } })
  .__speislyPool;
await pool?.end();
process.exit(exitCode);
