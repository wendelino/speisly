import { gte } from "drizzle-orm";
import { LOCALES, localizePath } from "@/i18n";
import { LEGAL_LOCALES } from "@/i18n/locales";
import { isLegalPath } from "@/i18n/path";
import { addDays, DAY_WINDOW, toUtcDate } from "@/lib/dates";
import { mensaMeal } from "@/lib/db/schema/schema";
import { db } from "./db";

/**
 * Öffentliche Seiten ohne Daten. Nicht dabei: persönliche Seiten (Favoriten,
 * Meine Daten), Offline-Seite und die Tagesseiten (Inhalt wechselt täglich,
 * der Plan von heute steht auf `/`).
 */
export const SITEMAP_PAGES = [
  "/",
  "/feedback",
  "/kontakt",
  "/impressum",
  "/datenschutz",
];

/**
 * Detailseiten aller Gerichte, die im Fenster der Tagesseiten (−365 Tage bis
 * Zukunft) auf einem Plan stehen
 */
export async function sitemapMealIds(today: string): Promise<string[]> {
  const rows = await db
    .selectDistinct({ id: mensaMeal.mealId })
    .from(mensaMeal)
    .where(gte(mensaMeal.date, toUtcDate(addDays(today, -DAY_WINDOW.past))))
    .orderBy(mensaMeal.mealId);
  return rows.map((row) => row.id);
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

/**
 * sitemap.xml: jeder Pfad in jeder Sprache, in der es ihn gibt
 * (Rechtstexte nur Deutsch und Englisch). Die Sprachvarianten verknüpft
 * jede Seite selbst per hreflang (components/layout/alternate-links.astro).
 */
export function buildSitemap(siteUrl: string, paths: string[]): string {
  const urls = paths.flatMap((path) =>
    (isLegalPath(path) ? LEGAL_LOCALES : LOCALES).map(
      (locale) => new URL(localizePath(path, locale), siteUrl).href
    )
  );
  const entries = urls
    .map(
      (url) =>
        `<url><loc>${url.replace(/[&<>"']/g, (c) => XML_ESCAPES[c])}</loc></url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

/** robots.txt; in einer Testumgebung ohne Sitemap (noindex kommt per Header) */
export function buildRobots(siteUrl: string, preview: boolean): string {
  const lines = ["User-agent: *", "Disallow: /admin", "Disallow: /api/"];
  if (!preview) {
    lines.push("", `Sitemap: ${new URL("/sitemap.xml", siteUrl).href}`);
  }
  return `${lines.join("\n")}\n`;
}
