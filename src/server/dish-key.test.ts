import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { sql, TransactionRollbackError } from "drizzle-orm";
import { db } from "./db";
import { dishKey, dishKeySource, normalizeDishText } from "./dish-key";

setDefaultTimeout(60_000);

/** Die temporären Funktionen aus Migration 0018, damit der Test genau sie prüft */
const MIGRATION_FUNCTIONS = readFileSync(
  new URL("../../drizzle/0018_dish_key.sql", import.meta.url),
  "utf8"
)
  .split("--> statement-breakpoint")
  .map((statement) => statement.trim())
  .filter((statement) =>
    statement.includes("CREATE OR REPLACE FUNCTION pg_temp.")
  );

const SAMPLES = [
  "Riesen-Currywurst [15] mit Pommes frites",
  "Ähren-Öl Übermut Straße",
  "Crème fraîche, Röstzwiebeln & Rote-Beete-Salat [15]",
  "5-er Sushi mit gepickeltem Gemüse,",
  "  Tagessuppe  ",
  'Pasta "Florentiner Art"',
  "",
];

describe("normalizeDishText", () => {
  test("ignores case, punctuation, spaces and markers; spells out umlauts", () => {
    expect(normalizeDishText("Riesen-Currywurst [15]")).toBe(
      "riesencurrywurst"
    );
    expect(normalizeDishText("riesen currywurst")).toBe("riesencurrywurst");
    expect(normalizeDishText("Ähren-Öl Übermut Straße")).toBe(
      "aehrenoeluebermutstrasse"
    );
    expect(normalizeDishText("5-er Sushi")).toBe(
      normalizeDishText("5er-Sushi")
    );
    // andere Zeichen als ASCII und Umlaute entfallen
    expect(normalizeDishText("Crème")).toBe("crme");
  });
});

describe("dishKeySource", () => {
  test("normal dish: meal + name, the side dish does not count", () => {
    expect(
      dishKeySource({
        mealId: "m1",
        name: "Gemüsecurry",
        subtitle: "mit Reis",
      })
    ).toBe("meal:m1:gemuesecurry");
  });

  test("generic name: name + subtitle, independent of the meal", () => {
    const a = { mealId: "m1", name: "Tagessuppe", subtitle: "Linsen-Suppe" };
    expect(dishKeySource(a)).toBe("text:tagessuppe:linsensuppe");
    expect(dishKey(a)).toBe(dishKey({ ...a, mealId: "m2" }));
    expect(dishKey({ ...a, subtitle: "" })).not.toBe(
      dishKey({ ...a, subtitle: "", mealId: "m2" })
    );
  });
});

describe.skipIf(!process.env.DATABASE_URL)(
  "dish key: TypeScript and SQL agree",
  () => {
    test("samples", async () => {
      expect(MIGRATION_FUNCTIONS).toHaveLength(2);
      // pg_temp gilt je Verbindung, die Transaktion hält eine fest; das
      // Rollback räumt die Funktionen wieder weg
      await db
        .transaction(async (tx) => {
          for (const statement of MIGRATION_FUNCTIONS) {
            await tx.execute(sql.raw(statement));
          }
          for (const name of SAMPLES) {
            for (const subtitle of SAMPLES) {
              const [row] = (
                await tx.execute(sql`
                  select pg_temp.speisly_dish_text(${name}) as text,
                         pg_temp.speisly_dish_key('m1', ${name}, ${subtitle}) as key`)
              ).rows as { text: string; key: string }[];
              expect(row).toEqual({
                text: normalizeDishText(name),
                key: dishKey({ mealId: "m1", name, subtitle }),
              });
            }
          }
          tx.rollback();
        })
        .catch((error: unknown) => {
          if (!(error instanceof TransactionRollbackError)) {
            throw error;
          }
        });
    });

    test("every serving and rating in the database", async () => {
      const servings = (
        await db.execute(
          sql`select meal_id, name, subtitle, dish_key from mensa_meal`
        )
      ).rows as {
        meal_id: string;
        name: string;
        subtitle: string;
        dish_key: string;
      }[];
      const wrong = servings.filter(
        (s) =>
          dishKey({ mealId: s.meal_id, name: s.name, subtitle: s.subtitle }) !==
          s.dish_key
      );
      expect(wrong).toEqual([]);

      // Bewertungen: Schlüssel aus ihrem Text, außer bei Doppelten aus der
      // Migration (dann am Gericht, siehe 0018)
      const ratings = (
        await db.execute(
          sql`select meal_id, rated_name, rated_subtitle, dish_key from meal_rating`
        )
      ).rows as {
        meal_id: string;
        rated_name: string;
        rated_subtitle: string;
        dish_key: string;
      }[];
      const off = ratings.filter((r) => {
        const text = { name: r.rated_name, subtitle: r.rated_subtitle };
        return ![
          dishKey({ mealId: r.meal_id, ...text }),
          dishKey({ mealId: r.meal_id, ...text, subtitle: "" }),
        ].includes(r.dish_key);
      });
      expect(off).toEqual([]);
    });
  }
);
