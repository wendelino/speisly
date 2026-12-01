-- Bestand bereinigen wie cleanDishText/cleanExtras (src/server/pipeline/dish/text.ts):
-- Kennzeichnungen wie [15] oder (F,A1) und Komma am Ende entfernen, Beilagen
-- nur aus Codes entfallen. Ohne Treffer bleibt ein Text exakt gleich. Die
-- Gerichtsschlüssel ändern sich nicht (normalizeDishText ignoriert Marker und
-- Satzzeichen), Änderungslogs bleiben als Historie unverändert. Würde ein
-- Name leer, bleibt er wie er ist. Buchstaben und Ziffern ausgeschrieben statt
-- als Bereich, damit das Ergebnis nicht von der Locale abhängt (wie 0018).
-- text.test.ts vergleicht die Funktion mit cleanDishText.
CREATE OR REPLACE FUNCTION pg_temp."speisly_clean_dish_text"("t" text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN x."c" = t THEN t
    ELSE regexp_replace(
      regexp_replace(regexp_replace(x."c", '\s{2,}', ' ', 'g'), '\s+,', ',', 'g'),
      '^\s+|\s+$', '', 'g') END
  FROM (SELECT regexp_replace(
    regexp_replace(t,
      '\s*(\[[^]]*\]|\(([ABCDEFGHIJKLMNOPQRSTUVWXYZ][0123456789]?|[0123456789]{1,4})(,\s*([ABCDEFGHIJKLMNOPQRSTUVWXYZ][0123456789]?|[0123456789]{1,4}))*\))',
      '', 'g'),
    '\s*,[\s,]*$', '') AS "c") AS x
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION pg_temp."speisly_clean_extras"("extras" text[]) RETURNS text[]
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT coalesce(array_agg(d."e" ORDER BY d."i"), '{}')
  FROM (
    SELECT pg_temp.speisly_clean_dish_text(u."x") AS "e", min(u."i") AS "i"
    FROM unnest(extras) WITH ORDINALITY AS u("x", "i")
    GROUP BY 1
  ) AS d
  WHERE d."e" <> ''
$$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION pg_temp."speisly_clean_name"("t" text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN pg_temp.speisly_clean_dish_text(t) ~ '\S'
    THEN pg_temp.speisly_clean_dish_text(t) ELSE t END
$$;--> statement-breakpoint
UPDATE "mensa_meal" SET
  "name" = pg_temp.speisly_clean_name("name"),
  "subtitle" = pg_temp.speisly_clean_dish_text("subtitle"),
  "extras" = pg_temp.speisly_clean_extras("extras")
WHERE "name" <> pg_temp.speisly_clean_name("name")
  OR "subtitle" <> pg_temp.speisly_clean_dish_text("subtitle")
  OR "extras" <> pg_temp.speisly_clean_extras("extras");--> statement-breakpoint
UPDATE "meal" SET
  "name" = pg_temp.speisly_clean_name("name"),
  "subtitle" = pg_temp.speisly_clean_dish_text("subtitle")
WHERE "name" <> pg_temp.speisly_clean_name("name")
  OR "subtitle" <> pg_temp.speisly_clean_dish_text("subtitle");--> statement-breakpoint
UPDATE "meal_rating" SET
  "rated_name" = pg_temp.speisly_clean_name("rated_name"),
  "rated_subtitle" = pg_temp.speisly_clean_dish_text("rated_subtitle")
WHERE "rated_name" <> pg_temp.speisly_clean_name("rated_name")
  OR "rated_subtitle" <> pg_temp.speisly_clean_dish_text("rated_subtitle");--> statement-breakpoint
UPDATE "dish_text" SET "label" = pg_temp.speisly_clean_name("label")
WHERE "label" <> pg_temp.speisly_clean_name("label");
