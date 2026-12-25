/**
 * Erzeugt das package.json des Produktions-Images (Dockerfile, Stage
 * `runtime-deps`). Der Server-Build bündelt alle Abhängigkeiten
 * (astro.config.mjs, `vite.ssr.noExternal`), die Start-Scripts bündelt
 * `bun build` nach start/. Zur Laufzeit fehlen dann nur:
 *
 *  - Pakete mit nativem Code, die nicht gebündelt werden können
 *    (`vite.ssr.external` in astro.config.mjs)
 *  - was Migration (drizzle/migrate.ts) und Bild-Backfill
 *    (scripts/images/backfill.ts) importieren; beide laufen ungebündelt
 *
 * Versionen exakt wie im Build installiert (bun.lock), damit Laufzeit und
 * Build dieselben Pakete nutzen.
 *
 *   bun scripts/build/runtime-package.ts > runtime/package.json
 */
import { readFileSync } from "node:fs";

const RUNTIME_DEPENDENCIES = [
  // nativer Code (astro.config.mjs, vite.ssr.external)
  "sharp",
  "@resvg/resvg-js",
  // Migration und Backfill
  "drizzle-orm",
  "pg",
] as const;

const installed = (name: string): string =>
  JSON.parse(readFileSync(`node_modules/${name}/package.json`, "utf8"))
    .version;

const root = JSON.parse(readFileSync("package.json", "utf8"));

const runtime = {
  name: root.name,
  version: root.version,
  private: true,
  // wie `start` in package.json, aber mit den gebündelten Start-Scripts
  // (exec: SIGTERM erreicht den Server, der dann geordnet herunterfährt)
  scripts: {
    start:
      "bun ./start/check-env.js && bun drizzle/migrate.ts && exec bun ./start/index.js",
  },
  dependencies: Object.fromEntries(
    RUNTIME_DEPENDENCIES.map((name) => [name, installed(name)])
  ),
};

console.log(JSON.stringify(runtime, null, 2));
