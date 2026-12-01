import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { readFileSync } from "node:fs";
import { sql, TransactionRollbackError } from "drizzle-orm";
import { db } from "../../db";
import { cleanDishText, cleanExtras } from "./text";

setDefaultTimeout(60_000);

/** Temporäre SQL-Funktionen aus Migration 0024 (Bestand bereinigen) */
const FUNCTIONS_0024 = readFileSync(
  new URL("../../../../drizzle/0024_clean_dish_text.sql", import.meta.url),
  "utf8"
)
  .split("--> statement-breakpoint")
  .map((statement) =>
    statement.slice(statement.indexOf("CREATE OR REPLACE FUNCTION")).trim()
  )
  .filter((statement) =>
    statement.startsWith("CREATE OR REPLACE FUNCTION pg_temp.")
  );

const SAMPLES = [
  "dazu Gewürzgurke [15]",
  "Giant-Burger [15] mit Peperonicreme, Tomate,",
  "Lasagne mit Sojabologneseb [15],",
  "Chickenburger mit Salsa, Remoulade,,",
  "Gnocchi  (F,A1)",
  "Remouladensauce [15] (15,C,F,A1)",
  "Metaxasauce (15) (1,12,15,E)",
  "(A1,C,F,H,45)",
  "Dip (F, A1)",
  "[15] Burger",
  "Gemüsemix ",
  "Pizza (vegan)",
  "Pasta (xl)",
  'Pasta "Florentiner Art"',
  "Ähren-Öl Übermut Straße",
  "",
];

const EXTRAS_SAMPLE = [
  "Rotkohl (1)",
  "Rotkohl [15] (15)",
  "(A1,C,F,H,45)",
  "Reis",
];

/** Funktionen in einer Transaktion anlegen, `run` ausführen, zurückrollen */
async function withFunctions(
  run: (
    tx: Parameters<Parameters<typeof db.transaction>[0]>[0]
  ) => Promise<void>
) {
  await db
    .transaction(async (tx) => {
      for (const statement of FUNCTIONS_0024) {
        await tx.execute(sql.raw(statement));
      }
      await run(tx);
      tx.rollback();
    })
    .catch((error: unknown) => {
      if (!(error instanceof TransactionRollbackError)) {
        throw error;
      }
    });
}

describe.skipIf(!process.env.DATABASE_URL)(
  "clean dish text: TypeScript and SQL (0024) agree",
  () => {
    test("migration defines the functions", () => {
      expect(FUNCTIONS_0024).toHaveLength(3);
    });

    test("samples and every text in the database", async () => {
      await withFunctions(async (tx) => {
        const { rows } = await tx.execute(sql`
          select t, pg_temp.speisly_clean_dish_text(t) as cleaned
            from (select jsonb_array_elements_text(${JSON.stringify(SAMPLES)}::jsonb) as t
                  union select name from mensa_meal
                  union select subtitle from mensa_meal
                  union select unnest(extras) from mensa_meal) as x`);
        const off = (rows as { t: string; cleaned: string }[]).filter(
          (row) => row.cleaned !== cleanDishText(row.t)
        );
        expect(off).toEqual([]);
      });
    });

    test("extras lists", async () => {
      await withFunctions(async (tx) => {
        const { rows } = await tx.execute(sql`
          select extras, pg_temp.speisly_clean_extras(extras) as cleaned
            from (select distinct extras from mensa_meal
                  union select array(select jsonb_array_elements_text(${JSON.stringify(EXTRAS_SAMPLE)}::jsonb))) as x`);
        const off = (rows as { extras: string[]; cleaned: string[] }[]).filter(
          (row) =>
            JSON.stringify(row.cleaned) !==
            JSON.stringify(cleanExtras(row.extras))
        );
        expect(off).toEqual([]);
      });
    });
  }
);
