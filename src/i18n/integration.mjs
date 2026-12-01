// @ts-check
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { LEGAL_PATHS, LOCALE_CODES } from "./locale-codes.mjs";

/**
 * Seiten in allen Sprachen ohne Kopien: Jede Seite unter src/pages bekommt
 * je Sprache außer Deutsch eine zweite Route mit Präfix
 * (`/en/day/[date]` → dieselbe Datei wie `/day/[date]`). Die Sprache liest
 * die Middleware aus dem Präfix (src/middleware.ts, `Astro.locals.i18n`).
 *
 * Ausgenommen: /admin, /api, /img, der Service Worker, robots.txt, die
 * Sitemap und 404 (Astro rendert
 * 404 für jeden unbekannten Pfad, die Sprache kommt auch dort aus dem
 * Präfix). Rechtstexte nur auf Englisch zusätzlich (locale-codes.mjs);
 * andere Sprachen leitet die Middleware dorthin um.
 */
const PAGES = fileURLToPath(new URL("../pages/", import.meta.url));
const SKIP_DIRS = new Set(["admin", "api", "img"]);
const SKIP_FILES = new Set([
  "404.astro",
  "sw.js.ts",
  "robots.txt.ts",
  "sitemap.xml.ts",
]);
const PAGE_FILE = /\.(astro|ts)$/;
const INDEX_SUFFIX = /\/index$/;

/** @returns {string[]} Dateien relativ zu src/pages */
function pageFiles(dir = PAGES) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return SKIP_DIRS.has(entry.name) ? [] : pageFiles(path);
    }
    if (SKIP_FILES.has(entry.name) || !PAGE_FILE.test(entry.name)) {
      return [];
    }
    if (entry.name.endsWith(".test.ts")) {
      return [];
    }
    return [relative(PAGES, path)];
  });
}

/** `day/[date].astro` → `/day/[date]`, `index.astro` → `/` */
function routeOf(/** @type {string} */ file) {
  const route = `/${file.replace(PAGE_FILE, "").replaceAll("\\", "/")}`;
  return route === "/index" ? "/" : route.replace(INDEX_SUFFIX, "");
}

/** @returns {import("astro").AstroIntegration} */
export function localizedRoutes() {
  return {
    name: "speisly-localized-routes",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        for (const file of pageFiles()) {
          const route = routeOf(file);
          const locales = LEGAL_PATHS.includes(route) ? ["en"] : LOCALE_CODES;
          for (const locale of locales) {
            if (locale === "de") {
              continue;
            }
            injectRoute({
              pattern: route === "/" ? `/${locale}` : `/${locale}${route}`,
              entrypoint: `./src/pages/${file}`,
            });
          }
        }
      },
    },
  };
}
