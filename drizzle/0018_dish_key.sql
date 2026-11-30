-- Gerichtsschlüssel (src/server/dish-key.ts): Bewertungen gehören zum Text,
-- nicht zur Quell-ID. Unter einer ID laufen teils verschiedene Gerichte
-- (Tagessuppen), dieselbe Suppe unter mehreren IDs.
--
-- Beide Funktionen müssen genau wie dish-key.ts rechnen (dish-key.test.ts
-- legt sie aus dieser Datei an und prüft das). Nur ASCII, damit die Locale
-- egal ist. Sie liegen in pg_temp: Sie gelten nur für diese Verbindung
-- (der Migrator führt alles in einer Transaktion aus), es bleibt nichts im
-- Schema zurück, und CREATE auf public ist dafür nicht nötig.
CREATE OR REPLACE FUNCTION pg_temp."speisly_dish_text"("t" text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT lower(regexp_replace(
    replace(replace(replace(replace(replace(replace(replace(
      regexp_replace(t, '\[[^]]*\]', '', 'g'),
      'Ä', 'ae'), 'Ö', 'oe'), 'Ü', 'ue'), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss'),
    '[^ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789]', '', 'g'))
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION pg_temp."speisly_dish_key"("meal_id" text, "name" text, "subtitle" text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT md5(CASE
    WHEN pg_temp.speisly_dish_text(name) IN ('tagessuppe', 'dessertteller', 'pizzanachtagesangebot')
      AND pg_temp.speisly_dish_text(subtitle) <> ''
    THEN 'text:' || pg_temp.speisly_dish_text(name) || ':' || pg_temp.speisly_dish_text(subtitle)
    ELSE 'meal:' || meal_id || ':' || pg_temp.speisly_dish_text(name)
  END)
$$;--> statement-breakpoint
ALTER TABLE "mensa_meal" ADD COLUMN "dish_key" varchar(32);--> statement-breakpoint
UPDATE "mensa_meal" SET "dish_key" = pg_temp.speisly_dish_key("meal_id", "name", "subtitle");--> statement-breakpoint
ALTER TABLE "mensa_meal" ALTER COLUMN "dish_key" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "meal_rating" ADD COLUMN "rated_name" varchar(255);--> statement-breakpoint
ALTER TABLE "meal_rating" ADD COLUMN "rated_subtitle" varchar(255) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "meal_rating" ADD COLUMN "dish_key" varchar(32);--> statement-breakpoint
-- Text der bewerteten Ausgabe; ist sie schon entfernt, der des Gerichts
UPDATE "meal_rating" AS r
SET "rated_name" = mm."name", "rated_subtitle" = mm."subtitle"
FROM "mensa_meal" AS mm
WHERE mm."id" = r."mensa_meal_id";--> statement-breakpoint
UPDATE "meal_rating" AS r
SET "rated_name" = m."name", "rated_subtitle" = m."subtitle"
FROM "meal" AS m
WHERE m."id" = r."meal_id" AND r."rated_name" IS NULL;--> statement-breakpoint
UPDATE "meal_rating" SET "dish_key" = pg_temp.speisly_dish_key("meal_id", "rated_name", "rated_subtitle");--> statement-breakpoint
-- Bisher eine Bewertung je Nutzer und Gericht, jetzt je Nutzer und
-- Schlüssel. Hat jemand dieselbe Suppe unter zwei IDs bewertet, behält nur
-- die neueste den gemeinsamen Schlüssel, die älteren bleiben an ihrem
-- Gericht (nichts wird gelöscht).
UPDATE "meal_rating" AS r
SET "dish_key" = md5('meal:' || r."meal_id" || ':' || pg_temp.speisly_dish_text(r."rated_name"))
FROM (
  SELECT "id", row_number() OVER (PARTITION BY "user_id", "dish_key" ORDER BY "updated_at" DESC, "id") AS "n"
  FROM "meal_rating"
) AS d
WHERE d."id" = r."id" AND d."n" > 1;--> statement-breakpoint
ALTER TABLE "meal_rating" ALTER COLUMN "rated_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "meal_rating" ALTER COLUMN "dish_key" SET NOT NULL;--> statement-breakpoint
DROP INDEX "meal_rating_meal_user_idx";--> statement-breakpoint
CREATE UNIQUE INDEX "meal_rating_user_dish_key_idx" ON "meal_rating" USING btree ("user_id","dish_key");--> statement-breakpoint
CREATE INDEX "meal_rating_dish_key_idx" ON "meal_rating" USING btree ("dish_key");--> statement-breakpoint
CREATE INDEX "meal_rating_meal_id_idx" ON "meal_rating" USING btree ("meal_id");--> statement-breakpoint
CREATE INDEX "mensa_meal_dish_key_idx" ON "mensa_meal" USING btree ("dish_key");
