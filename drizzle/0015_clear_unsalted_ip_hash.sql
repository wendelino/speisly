-- IP-Hashes bis hierher waren SHA-256 ohne Salt: Bei IPv4 lässt sich die
-- Adresse durch Ausprobieren aller 2^32 Werte zurückrechnen, sie waren also
-- kaum besser als Klartext. Neue Werte sind HMAC-SHA-256 mit IP_HASH_SECRET
-- (src/server/user.ts). Die alten lassen sich nicht umrechnen (die IPs sind
-- nicht gespeichert) und werden nirgends gelesen, deshalb geleert.
UPDATE "user" SET "ip_hash" = '' WHERE "ip_hash" <> '';
