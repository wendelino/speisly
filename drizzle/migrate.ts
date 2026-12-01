import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const migrationsFolder = import.meta.dir;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/**
 * Läufe, die beim letzten Stopp noch liefen (Neustart, Deploy, abgebrochener
 * Test), als fehlgeschlagen abschließen. `bun run start` migriert vor dem
 * Serverstart, es läuft also noch kein Sync dieses Prozesses.
 */
async function closeStaleSyncRuns() {
  const { rowCount } = await pool.query(`UPDATE "sync_run"
    SET "status" = 'failed', "error" = 'abgebrochen (Neustart)', "finished_at" = now()
    WHERE "status" = 'running' AND "started_at" < now() - interval '10 minutes'`);
  if (rowCount) {
    console.log(`sync_run: ${rowCount} hängende(n) Lauf/Läufe abgeschlossen`);
  }
}

try {
  await migrate(drizzle(pool), { migrationsFolder });
  await closeStaleSyncRuns();
  console.log("done");
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await pool.end();
}
