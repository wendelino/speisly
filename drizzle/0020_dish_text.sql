CREATE TYPE "public"."dish_text_source" AS ENUM('bestand', 'neu', 'tippfehler', 'ki', 'admin');--> statement-breakpoint
CREATE TABLE "dish_key_alias" (
	"from_key" varchar(32) PRIMARY KEY NOT NULL,
	"to_key" varchar(32) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dish_text" (
	"scope" varchar(64) NOT NULL,
	"text" varchar(255) NOT NULL,
	"label" varchar(255) NOT NULL,
	"dish_key" varchar(32) NOT NULL,
	"source" "dish_text_source" NOT NULL,
	"similarity" real,
	"matched" varchar(255),
	"sync_run_id" varchar(32),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dish_text_scope_text_pk" PRIMARY KEY("scope","text")
);
--> statement-breakpoint
ALTER TABLE "dish_text" ADD CONSTRAINT "dish_text_sync_run_id_sync_run_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sync_run"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dish_text_dish_key_idx" ON "dish_text" USING btree ("dish_key");--> statement-breakpoint
-- Bestand: je Scope und normalisiertem Text der Schlüssel seiner Ausgaben
-- (src/server/pipeline/dish/text.ts). Die Schlüssel aus 0018 sind md5 von
-- Scope und Text, deshalb passt alles ohne Umrechnung. Gleiche Funktion wie
-- in 0018 (key.test.ts vergleicht beide), nur für diese Verbindung (pg_temp).
CREATE OR REPLACE FUNCTION pg_temp."speisly_dish_text"("t" text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT lower(regexp_replace(
    replace(replace(replace(replace(replace(replace(replace(
      regexp_replace(t, '\[[^]]*\]', '', 'g'),
      'Ä', 'ae'), 'Ö', 'oe'), 'Ü', 'ue'), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss'),
    '[^ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789]', '', 'g'))
$$;--> statement-breakpoint
INSERT INTO "dish_text" ("scope", "text", "label", "dish_key", "source", "created_at")
SELECT DISTINCT ON (t."scope", t."text")
  t."scope", t."text", t."label", t."dish_key", 'bestand', t."date"
FROM (
  SELECT
    CASE WHEN x."generic" THEN 'text:' || x."n" ELSE 'meal:' || x."meal_id" END AS "scope",
    CASE WHEN x."generic" THEN x."s" ELSE x."n" END AS "text",
    left(btrim(CASE WHEN x."generic" THEN x."subtitle" ELSE x."name" END), 255) AS "label",
    x."dish_key",
    x."date"
  FROM (
    SELECT mm."meal_id", mm."name", mm."subtitle", mm."dish_key", mm."date",
      pg_temp.speisly_dish_text(mm."name") AS "n",
      pg_temp.speisly_dish_text(mm."subtitle") AS "s",
      pg_temp.speisly_dish_text(mm."name") IN ('tagessuppe', 'dessertteller', 'pizzanachtagesangebot')
        AND pg_temp.speisly_dish_text(mm."subtitle") <> '' AS "generic"
    FROM "mensa_meal" AS mm
  ) AS x
) AS t
ORDER BY t."scope", t."text", t."date", t."dish_key";
