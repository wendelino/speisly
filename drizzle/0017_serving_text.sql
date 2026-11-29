-- Name und Untertitel je Ausgabe (docs/datenpipeline.md): Die API wandelt den
-- Text einer Quell-ID je Tag ab; bisher zeigte jeder Tag den Text des letzten
-- Syncs. meal_unique (Name + Untertitel + Bild) entfällt, er passte nicht zur
-- API und ließ Updates scheitern (Tagessuppen, Bratapfel 1884/1885).
DROP INDEX "meal_unique";--> statement-breakpoint
ALTER TABLE "mensa_meal" ADD COLUMN "name" varchar(255);--> statement-breakpoint
ALTER TABLE "mensa_meal" ADD COLUMN "subtitle" varchar(255) DEFAULT '' NOT NULL;--> statement-breakpoint
-- 1. Näherung aus dem Änderungslog: der Text, der am Ende des Ausgabetags
-- galt (letzte Änderung davor, sonst der alte Wert der ersten danach, sonst
-- der heutige). Leere Namen (alter Sync) zählen nicht.
UPDATE "mensa_meal" AS mm
SET
  "name" = coalesce(
    (SELECT c."next" #>> '{}' FROM "meal_change" c
      WHERE c."meal_id" = mm."meal_id" AND c."field" = 'name' AND c."mensa_meal_id" IS NULL
        AND c."created_at" < (mm."date" + interval '1 day') AT TIME ZONE 'Europe/Berlin'
        AND c."next" #>> '{}' <> ''
      ORDER BY c."created_at" DESC LIMIT 1),
    (SELECT c."prev" #>> '{}' FROM "meal_change" c
      WHERE c."meal_id" = mm."meal_id" AND c."field" = 'name' AND c."mensa_meal_id" IS NULL
        AND c."created_at" >= (mm."date" + interval '1 day') AT TIME ZONE 'Europe/Berlin'
        AND c."prev" #>> '{}' <> ''
      ORDER BY c."created_at" ASC LIMIT 1),
    m."name"
  ),
  "subtitle" = coalesce(
    (SELECT c."next" #>> '{}' FROM "meal_change" c
      WHERE c."meal_id" = mm."meal_id" AND c."field" = 'subtitle' AND c."mensa_meal_id" IS NULL
        AND c."created_at" < (mm."date" + interval '1 day') AT TIME ZONE 'Europe/Berlin'
      ORDER BY c."created_at" DESC LIMIT 1),
    (SELECT c."prev" #>> '{}' FROM "meal_change" c
      WHERE c."meal_id" = mm."meal_id" AND c."field" = 'subtitle' AND c."mensa_meal_id" IS NULL
        AND c."created_at" >= (mm."date" + interval '1 day') AT TIME ZONE 'Europe/Berlin'
      ORDER BY c."created_at" ASC LIMIT 1),
    m."subtitle"
  )
FROM "meal" AS m
WHERE m."id" = mm."meal_id";--> statement-breakpoint
-- 2. exakt aus den gespeicherten API-Antworten (seit 28.10.2026): letzte
-- Antwort je Quell-ID und Tag. Innerhalb einer Antwort hat eine ID überall
-- denselben Text; nur bei zusammengelegten IDs (MEAL_SRC_ID_MAPPINGS) gewinnt
-- eine davon.
WITH "valid" AS MATERIALIZED (
  SELECT "created_at", "body"::jsonb AS "b" FROM "api_response"
  WHERE "url" LIKE '%/food_plans%' AND "status" = 200 AND pg_input_is_valid("body", 'jsonb')
), "items" AS (
  SELECT
    CASE (x -> 'food' ->> 'id')
      WHEN '835' THEN 'apfel_strudel' WHEN '1883' THEN 'apfel_strudel'
      WHEN '1522' THEN 'pp_burger' WHEN '1492' THEN 'pp_burger'
      WHEN '1614' THEN 'k_suppe' WHEN '1641' THEN 'k_suppe'
      ELSE x -> 'food' ->> 'id'
    END AS "src_id",
    left(x ->> 'date', 10)::date AS "day",
    left(x -> 'food' ->> 'name', 255) AS "name",
    left(coalesce(x -> 'food' ->> 'name_2', ''), 255) AS "subtitle",
    v."created_at"
  FROM "valid" v, jsonb_array_elements(v."b" -> 'data') x
  WHERE jsonb_typeof(v."b" -> 'data') = 'array'
), "latest" AS (
  SELECT DISTINCT ON ("src_id", "day") "src_id", "day", "name", "subtitle"
  FROM "items" WHERE coalesce(btrim("name"), '') <> ''
  ORDER BY "src_id", "day", "created_at" DESC
)
UPDATE "mensa_meal" AS mm
SET "name" = l."name", "subtitle" = l."subtitle"
FROM "meal" AS m, "latest" AS l
WHERE m."id" = mm."meal_id" AND m."data_source_slug" = 'meine-mensa-api'
  AND m."src_id" = l."src_id" AND mm."date"::date = l."day";--> statement-breakpoint
-- 3. Gericht = Text seiner neuesten Ausgabe (repariert auch leere Namen)
UPDATE "meal" AS m
SET "name" = s."name", "subtitle" = s."subtitle"
FROM (
  SELECT DISTINCT ON ("meal_id") "meal_id", "name", "subtitle"
  FROM "mensa_meal" WHERE "name" <> ''
  ORDER BY "meal_id", "date" DESC
) AS s
WHERE s."meal_id" = m."id" AND (m."name", m."subtitle") IS DISTINCT FROM (s."name", s."subtitle");--> statement-breakpoint
ALTER TABLE "mensa_meal" ALTER COLUMN "name" SET NOT NULL;
