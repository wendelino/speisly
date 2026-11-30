import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { sql, TransactionRollbackError } from "drizzle-orm";
import { db } from "../../db";
import { dishKey, newDishKey } from "./key";
import { dishTextOf, normalizeDishText } from "./text";

setDefaultTimeout(60_000);

/** Temporäre SQL-Funktionen einer Migration, damit der Test genau sie prüft */
function migrationFunctions(file: string): string[] {
  return readFileSync(
    new URL(`../../../../drizzle/${file}`, import.meta.url),
    "utf8"
  )
    .split("--> statement-breakpoint")
    .map((statement) =>
      statement.slice(statement.indexOf("CREATE OR REPLACE FUNCTION")).trim()
    )
    .filter((statement) =>
      statement.startsWith("CREATE OR REPLACE FUNCTION pg_temp.")
    );
}
const FUNCTIONS_0018 = migrationFunctions("0018_dish_key.sql");
const FUNCTIONS_0020 = migrationFunctions("0020_dish_text.sql");

const SAMPLES = [
  "Riesen-Currywurst [15] mit Pommes frites",
  "Ähren-Öl Übermut Straße",
  "Crème fraîche, Röstzwiebeln & Rote-Beete-Salat [15]",
  "5-er Sushi mit gepickeltem Gemüse,",
  "  Tagessuppe  ",
  'Pasta "Florentiner Art"',
  "",
];

describe("newDishKey", () => {
  test("md5 of scope and text, as in migration 0018", () => {
    expect(newDishKey({ scope: "meal:m1", text: "gemuesecurry" })).toBe(
      dishKey({ mealId: "m1", name: "Gemüsecurry", subtitle: "mit Reis" })
    );
  });

  test("generic names share the key across meals", () => {
    const a = { mealId: "m1", name: "Tagessuppe", subtitle: "Linsen-Suppe" };
    expect(dishKey(a)).toBe(dishKey({ ...a, mealId: "m2" }));
    expect(dishKey({ ...a, subtitle: "" })).not.toBe(
      dishKey({ ...a, subtitle: "", mealId: "m2" })
    );
  });
});

describe.skipIf(!process.env.DATABASE_URL)(
  "dish text: TypeScript and SQL agree",
  () => {
    test("0020 uses the normalization of 0018", () => {
      expect(FUNCTIONS_0018).toHaveLength(2);
      expect(FUNCTIONS_0020).toEqual([FUNCTIONS_0018[0]]);
    });

    test("samples", async () => {
      // pg_temp gilt je Verbindung, die Transaktion hält eine fest; das
      // Rollback räumt die Funktionen wieder weg
      await db
        .transaction(async (tx) => {
          for (const statement of FUNCTIONS_0018) {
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

    test("every serving's key is known in dish_text", async () => {
      const { rows } = await db.execute(sql`
        select count(*)::int as n from mensa_meal mm
         where not exists (select 1 from dish_text dt where dt.dish_key = mm.dish_key)`);
      expect(rows[0]).toEqual({ n: 0 });
    });

    test("recent servings match the dish_text entry of their text", async () => {
      const servings = (
        await db.execute(sql`
          select mm.meal_id, mm.name, mm.subtitle, mm.dish_key from mensa_meal mm
           order by mm.date desc limit 2000`)
      ).rows as {
        meal_id: string;
        name: string;
        subtitle: string;
        dish_key: string;
      }[];
      const known = new Map(
        (
          (await db.execute(sql`select scope, text, dish_key from dish_text`))
            .rows as { scope: string; text: string; dish_key: string }[]
        ).map((row) => [`${row.scope}\n${row.text}`, row.dish_key])
      );
      const off = servings.filter((s) => {
        const text = dishTextOf({
          mealId: s.meal_id,
          name: s.name,
          subtitle: s.subtitle,
        });
        return known.get(`${text.scope}\n${text.text}`) !== s.dish_key;
      });
      expect(off).toEqual([]);
    });
  }
);
