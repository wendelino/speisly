import { afterAll, describe, expect, test } from "bun:test";
import { inArray } from "drizzle-orm";
import { dishTranslation } from "@/lib/db/schema/schema";
import { db } from "../db";
import type { Translate } from "./ai";
import { localizeExtras, localizeTexts } from "./localize";
import { limitJobs, planJobs, translateMissing } from "./run";
import { dishSource, extraSource, hashOf } from "./text";

/** gefälschte KI: übersetzt alles mit Präfix und zählt die Aufrufe */
function fakeTranslate() {
  const calls: { texts: number; locales: readonly string[] }[] = [];
  const translate: Translate = (texts, locales) => {
    calls.push({ texts: texts.length, locales });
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
  return { translate, calls };
}

describe("planJobs", () => {
  const texts = Array.from({ length: 45 }, (_, i) =>
    dishSource(`Gericht ${i}`, "")
  );

  test("dedupes, skips existing pairs and groups by missing languages", async () => {
    const done = hashOf(texts[0]);
    const jobs = await planJobs([...texts, texts[1], dishSource(" ", "")], {
      locales: ["en", "fr"],
      // Text 0 komplett, Text 1 nur auf Englisch übersetzt
      existing: () =>
        Promise.resolve(
          new Set([`${done}:en`, `${done}:fr`, `${hashOf(texts[1])}:en`])
        ),
    });
    expect(jobs.map((job) => [job.texts.length, job.locales])).toEqual([
      [1, ["fr"]],
      [20, ["en", "fr"]],
      [20, ["en", "fr"]],
      [3, ["en", "fr"]],
    ]);
  });

  test("limitJobs cuts at the text limit", async () => {
    const jobs = await planJobs(texts, {
      locales: ["en"],
      existing: () => Promise.resolve(new Set()),
    });
    expect(limitJobs(jobs, 25).map((job) => job.texts.length)).toEqual([20, 5]);
  });
});

describe("translateMissing", () => {
  test("a failing batch does not stop the others", async () => {
    let n = 0;
    const saved: string[] = [];
    const result = await translateMissing(
      Array.from({ length: 30 }, (_, i) => extraSource(`Beilage ${i}`)),
      {
        locales: ["en"],
        existing: () => Promise.resolve(new Set()),
        save: (rows) => {
          saved.push(...rows.map((row) => row.name));
          return Promise.resolve();
        },
        translate: (texts, locales) => {
          n += 1;
          return n === 1
            ? Promise.reject(new Error("timeout"))
            : fakeTranslate().translate(texts, locales);
        },
      }
    );
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0].job.texts).toHaveLength(20);
    expect(result.rows).toBe(10);
    expect(saved).toHaveLength(10);
  });
});

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("translations (integration)", () => {
  const tag = `Übersetzungstest ${Date.now()}`;
  const texts = [
    dishSource(`${tag} Gulasch`, "dazu Klöße"),
    dishSource(`${tag} Suppe`, ""),
    extraSource(`${tag} Salat`),
  ];
  const hashes = texts.map(hashOf);

  afterAll(async () => {
    await db
      .delete(dishTranslation)
      .where(inArray(dishTranslation.sourceHash, hashes));
  });

  test("second run sends no request", async () => {
    const first = fakeTranslate();
    const result = await translateMissing(texts, {
      translate: first.translate,
      locales: ["en", "ar"],
    });
    expect(result.rows).toBe(6);
    expect(first.calls).toEqual([{ texts: 3, locales: ["en", "ar"] }]);

    const second = fakeTranslate();
    await translateMissing(texts, {
      translate: second.translate,
      locales: ["en", "ar"],
    });
    expect(second.calls).toEqual([]);

    // neue Sprache: nur die fehlt
    const third = fakeTranslate();
    await translateMissing(texts, {
      translate: third.translate,
      locales: ["en", "ar", "fr"],
    });
    expect(third.calls).toEqual([{ texts: 3, locales: ["fr"] }]);
  });

  test("localize replaces translated texts, German fallback otherwise", async () => {
    const [gulasch, missing] = await localizeTexts(
      [
        { id: "a", name: `${tag} Gulasch`, subtitle: "dazu Klöße" },
        { id: "b", name: `${tag} unbekannt`, subtitle: "" },
      ],
      "en"
    );
    expect(gulasch).toEqual({
      id: "a",
      name: `en:${tag} Gulasch`,
      subtitle: "en:dazu Klöße",
      original: { name: `${tag} Gulasch`, subtitle: "dazu Klöße" },
    });
    expect(missing).toEqual({
      id: "b",
      name: `${tag} unbekannt`,
      subtitle: "",
      lang: "de",
    });
    // Deutsch: unverändert, ohne Abfrage
    const german = [{ name: `${tag} Gulasch`, subtitle: "dazu Klöße" }];
    expect(await localizeTexts(german, "de")).toBe(german);

    expect(await localizeExtras([`${tag} Salat`, `${tag} Brot`], "ar")).toEqual(
      [{ text: `ar:${tag} Salat` }, { text: `${tag} Brot`, lang: "de" }]
    );
  });
});
