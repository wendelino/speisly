import { describe, expect, test } from "bun:test";
import type { Translate, TranslationRow } from "./ai";
import { type CliDeps, DEFAULT_LIMIT, runTranslateCli } from "./cli";
import type { StockText } from "./store";
import { hashOf } from "./text";

/** 30 Texte im Bestand, neueste zuerst (wie loadSourceTexts) */
const STOCK: StockText[] = Array.from({ length: 30 }, (_, i) => ({
  kind: i % 3 === 0 ? "extra" : "dish",
  name: `Gericht ${i}`,
  subtitle: i % 3 === 0 ? "" : "dazu Reis",
  mealId: `meal-${i}`,
  lastServed: `2026-12-${String(30 - i).padStart(2, "0")}`,
}));

function setup(overrides: Partial<CliDeps> = {}) {
  const sent: string[][] = [];
  const saved: TranslationRow[] = [];
  const lines: string[] = [];
  const logs: string[] = [];
  const translate: Translate = (texts, locales) => {
    sent.push(texts.map((text) => text.name));
    return Promise.resolve({
      rows: texts.flatMap((text) =>
        locales.map((locale) => ({
          sourceHash: hashOf(text),
          locale,
          kind: text.kind,
          name: `${locale}:${text.name}`,
          subtitle: text.subtitle ? `${locale}:${text.subtitle}` : "",
          model: "fake",
        }))
      ),
      rejected: [],
    });
  };
  const deps: CliDeps = {
    translate,
    model: "fake",
    loadTexts: () => Promise.resolve(STOCK),
    existing: () => Promise.resolve(new Set()),
    save: (rows) => {
      saved.push(...rows);
      return Promise.resolve();
    },
    log: (...parts) => logs.push(parts.map(String).join(" ")),
    print: (line) => lines.push(line),
    ...overrides,
  };
  return { deps, sent, saved, lines, logs };
}

describe("runTranslateCli", () => {
  test("without options only the 5 newest texts, shown with links", async () => {
    const { deps, sent, saved, lines } = setup();
    expect(await runTranslateCli({}, deps)).toBe(0);
    expect(sent.flat()).toEqual(
      STOCK.slice(0, DEFAULT_LIMIT).map((t) => t.name)
    );
    // 5 Texte × 8 Sprachen
    expect(saved).toHaveLength(40);
    expect(lines).toContain("Beilage: Gericht 0");
    expect(lines).toContain("Gericht: Gericht 1 | dazu Reis");
    expect(lines).toContain(
      "  zuletzt 2026-12-29 · /admin/meal/meal-1 · /en/day/2026-12-29"
    );
    expect(lines).toContain("  en: en:Gericht 1 | en:dazu Reis");
  });

  test("--limit and --all", async () => {
    const limited = setup();
    await runTranslateCli({ limit: "12", locales: ["en"] }, limited.deps);
    expect(limited.saved).toHaveLength(12);

    const all = setup();
    await runTranslateCli({ all: true, locales: ["en", "ar"] }, all.deps);
    expect(all.saved).toHaveLength(60);
    // Pakete zu 20
    expect(all.sent.map((batch) => batch.length)).toEqual([20, 10]);
  });

  test("--dry-run translates and shows, but writes nothing", async () => {
    const { deps, sent, saved, lines } = setup();
    expect(await runTranslateCli({ dryRun: true }, deps)).toBe(0);
    expect(sent.flat()).toHaveLength(DEFAULT_LIMIT);
    expect(saved).toEqual([]);
    expect(lines.length).toBeGreaterThan(0);
  });

  test("already translated texts are skipped, the run continues with the next", async () => {
    const done = new Set(
      STOCK.slice(0, 5).flatMap((text) =>
        ["en"].map((locale) => `${hashOf(text)}:${locale}`)
      )
    );
    const { deps, sent } = setup({ existing: () => Promise.resolve(done) });
    await runTranslateCli({ locales: ["en"] }, deps);
    expect(sent.flat()).toEqual(STOCK.slice(5, 10).map((t) => t.name));
  });

  test("wrong calls", async () => {
    const { deps, sent } = setup();
    expect(await runTranslateCli({ locales: ["de"] }, deps)).toBe(1);
    expect(await runTranslateCli({ locales: ["xx"] }, deps)).toBe(1);
    expect(await runTranslateCli({ limit: "0" }, deps)).toBe(1);
    expect(await runTranslateCli({ limit: "abc" }, deps)).toBe(1);
    expect(await runTranslateCli({ all: true, limit: "5" }, deps)).toBe(1);
    expect(await runTranslateCli({}, { ...deps, translate: null })).toBe(1);
    expect(sent).toEqual([]);
  });

  test("failed batch: exit code 2, nothing saved", async () => {
    const { deps, saved } = setup({
      translate: () => Promise.reject(new Error("timeout")),
    });
    expect(await runTranslateCli({}, deps)).toBe(2);
    expect(saved).toEqual([]);
  });
});
