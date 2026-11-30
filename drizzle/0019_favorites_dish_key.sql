-- Favoriten der Push-Abos: Gericht-IDs → Gerichtsschlüssel (wie 0018 für
-- die Bewertungen). Je Gericht der Schlüssel seiner neuesten Ausgabe, wie
-- ihn die Detailseite ohne ?mmid zeigt; der Browser rechnet seine Favoriten
-- genauso um (src/server/queries/favorites.ts, `legacyFavoriteKeys`).
-- Reihenfolge bleibt, Doppelte fallen weg, Gerichte ohne Ausgabe entfallen.
UPDATE "push_subscription" AS p
SET "favorites" = COALESCE((
  SELECT array_agg(d."key" ORDER BY d."ord")
  FROM (
    SELECT DISTINCT ON (s."key") s."key", f."ord"
    FROM unnest(p."favorites") WITH ORDINALITY AS f("meal_id", "ord")
    CROSS JOIN LATERAL (
      SELECT mm."dish_key" AS "key"
      FROM "mensa_meal" AS mm
      WHERE mm."meal_id" = f."meal_id"
      ORDER BY mm."date" DESC, mm."id"
      LIMIT 1
    ) AS s
    ORDER BY s."key", f."ord"
  ) AS d
), '{}')
WHERE cardinality(p."favorites") > 0;
