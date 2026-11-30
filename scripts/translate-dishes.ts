/**
 * Übersetzt Gerichtstexte aus dem Bestand per KI
 * (docs/gerichte-uebersetzen.md). Neue Texte übersetzt danach der Sync.
 *
 *   bun --env-file=.env scripts/translate-dishes.ts                 # 5 neueste Texte
 *   bun --env-file=.env scripts/translate-dishes.ts --limit 50
 *   bun --env-file=.env scripts/translate-dishes.ts --all
 *   bun --env-file=.env scripts/translate-dishes.ts --dry-run       # nichts schreiben
 *   … [--locale en,fr]
 *
 * Ohne `--limit`/`--all` nur 5 Texte (die neuesten Ausgaben zuerst), damit
 * man das Ergebnis erst ansieht: Das Script zeigt je Text alle Sprachen und
 * Links auf Admin- und Tagesseite. Modell: `AI_TRANSLATE_MODEL`, zum
 * Vergleichen vor den Befehl setzen (`AI_TRANSLATE_MODEL=… bun …`).
 *
 * Braucht DATABASE_URL, AI_API_URL und AI_API_TOKEN. Schon übersetzte
 * Texte werden übersprungen, jeder Lauf macht also mit den nächsten weiter.
 * Ein kaputtes Paket wird geloggt und beim nächsten Lauf erneut versucht.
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
    all: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
  },
});

const { translate, translateConfig } = await import(
  "../src/server/translations"
);
const { runTranslateCli } = await import("../src/server/translations/cli");

const exitCode = await runTranslateCli(
  {
    locales: args.locale?.split(",").map((code) => code.trim()),
    limit: args.limit,
    all: args.all,
    dryRun: args["dry-run"],
  },
  { translate, model: translateConfig?.model ?? "–" }
);
const pool = (globalThis as { __speislyPool?: { end: () => Promise<void> } })
  .__speislyPool;
await pool?.end();
process.exit(exitCode);
