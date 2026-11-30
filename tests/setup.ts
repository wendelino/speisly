/**
 * Preload für `bun test`: stellt die virtuellen Astro-Module bereit, die es
 * nur innerhalb von Vite/Astro gibt. Werte kommen aus der Umgebung
 * (Bun lädt `.env`/`.env.local` automatisch).
 *
 * Mit DATABASE_URL schreiben die Integrationstests in diese DB. Was dabei in
 * `error_log` und `api_response` landet, räumt `afterAll` wieder ab (siehe
 * `keepLogs`), damit Testfehler keine echten Fehler überdecken.
 */

import { afterAll, beforeAll } from "bun:test";
import { plugin } from "bun";

const env = process.env;
const TEST_API_URL = "https://api.example.test";

plugin({
  name: "astro-env-for-tests",
  setup(build) {
    build.module("astro:env/server", () => ({
      loader: "object",
      exports: {
        DATABASE_URL: env.DATABASE_URL,
        JWT_SECRET: env.JWT_SECRET ?? "test-secret",
        JWT_ALGORITHM: env.JWT_ALGORITHM ?? "HS256",
        IP_HASH_SECRET: env.IP_HASH_SECRET ?? "test-ip-secret",
        LEGAL_NAME: undefined,
        LEGAL_ADDRESS: undefined,
        LEGAL_EMAIL: undefined,
        API_BEARER_TOKEN: env.API_BEARER_TOKEN ?? "test-token",
        // fest: Tests rufen die API nie echt auf, und gespeicherte
        // Test-Antworten (`api_response`) sind an der URL erkennbar
        MEINE_MENSA_API_URL: TEST_API_URL,
        IMAGE_DIR: env.IMAGE_DIR ?? "./data/img-test",
        IMAGE_SOURCE_URL: "https://meine-mensa.de/mediathek/",
        ALLERGEN_INFO_URL: "https://allergene.example.test/",
        TELEGRAM_BOT_TOKEN: undefined,
        TELEGRAM_CHAT_ID: undefined,
        OIDC_ISSUER: "https://sso.example.test",
        OIDC_CLIENT_ID: "speisly-test",
        OIDC_CLIENT_SECRET: "test-client-secret",
        ADMIN_GROUP: "speisly-admin",
        SITE_URL: env.SITE_URL ?? "https://speisly.de",
        VAPID_PRIVATE_KEY: undefined,
        VAPID_PUBLIC_KEY: undefined,
        VAPID_SUBJECT: undefined,
        UMAMI_SCRIPT_URL: undefined,
        UMAMI_WEBSITE_ID: undefined,
        // Tests rufen nie eine KI auf (ai.test.ts mit eigenem fetch)
        AI_API_URL: undefined,
        AI_API_TOKEN: undefined,
        AI_MODEL: "mistralai/Mistral-Small-4-119B-2603",
        AI_TRANSLATE_MODEL: "google/gemma-4-31B-it",
      },
    }));
  },
});

/**
 * Stand von `error_log` vor den Tests; danach werden neue Zeilen gelöscht und
 * hochgezählte zurückgesetzt. Läuft gleichzeitig ein echter Sync gegen
 * dieselbe DB, gehen dessen Fehler aus dieser Zeit mit verloren.
 */
async function keepLogs() {
  const { db } = await import("@/server/db");
  const { flushErrorLog } = await import("@/server/log");
  const { errorLog } = await import("@/lib/db/schema/error-log");
  const { apiResponse } = await import("@/lib/db/schema/api-response");
  const { eq, like, notInArray } = await import("drizzle-orm");
  const snapshot = await db.select().from(errorLog);

  return async () => {
    await flushErrorLog();
    await db
      .delete(apiResponse)
      .where(like(apiResponse.url, `${TEST_API_URL}%`));
    const known = snapshot.map((row) => row.id);
    await db
      .delete(errorLog)
      .where(known.length > 0 ? notInArray(errorLog.id, known) : undefined);
    // nur zurücksetzen, was sich geändert hat (entfernte DB: jede Query zählt)
    const after = new Map(
      (await db.select().from(errorLog)).map((row) => [row.id, row])
    );
    for (const { id, ...row } of snapshot) {
      const now = after.get(id);
      if (now && JSON.stringify({ id, ...row }) !== JSON.stringify(now)) {
        await db.update(errorLog).set(row).where(eq(errorLog.id, id));
      }
    }
  };
}

let restoreLogs: (() => Promise<void>) | undefined;
// eigene Timeouts: gegen eine entfernte DB reichen die 5 s von bun nicht
const HOOK_TIMEOUT = 60_000;
beforeAll(async () => {
  if (env.DATABASE_URL) {
    restoreLogs = await keepLogs();
  }
}, HOOK_TIMEOUT);

// Alle Testdateien teilen sich den DB-Pool (src/server/db.ts); einmal am Ende schließen.
afterAll(async () => {
  await restoreLogs?.();
  const pool = (globalThis as { __speislyPool?: { end: () => Promise<void> } })
    .__speislyPool;
  await pool?.end();
}, HOOK_TIMEOUT);
