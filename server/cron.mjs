import { CronJob } from "cron";

/**
 * Zeitpläne für den Daten-Sync (Europe/Berlin).
 * Alle Jobs rufen den Sync-Endpoint im selben Prozess auf: Dort lebt der
 * Route Cache, der nach dem Sync gezielt invalidiert wird. Scope „notify“
 * ruft stattdessen /api/notify (Push für Favoriten).
 */
export const SCHEDULES = [
  // Speiseplan von heute aktualisieren (werktags, morgens/mittags/abends)
  { cron: "17 7,10,17 * * 1-5", scope: "today" },
  // heute bis +7 Tage (nachts vor Werktagen)
  { cron: "17 2 * * 0-4", scope: "week" },
  // nach Mitternacht: Startseite neu, Seiten vorwärmen
  { cron: "1 0 * * *", scope: "midnight" },
  // abends vor Werktagen: Push „Favorit morgen auf dem Plan“ (/api/notify)
  { cron: "0 18 * * 0-4", scope: "notify" },
];

const TIME_ZONE = "Europe/Berlin";

/**
 * @param {{ baseUrl: string, token: string, scope: string, fetch?: typeof fetch }} options
 * @returns {Promise<boolean>} ob der Aufruf erfolgreich war
 */
export async function triggerSync({
  baseUrl,
  token,
  scope,
  fetch: fetchImpl = fetch,
}) {
  const started = Date.now();
  try {
    const path =
      scope === "notify" ? "/api/notify" : `/api/sync?scope=${scope}`;
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        // ohne Content-Type blockt der CSRF-Schutz (src/server/origin-check.ts) den POST
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10 * 60 * 1000),
    });
    const body = await res.json().catch(() => null);
    const ms = Date.now() - started;
    if (!res.ok) {
      console.error(`[cron] ${scope}: HTTP ${res.status} (${ms} ms)`, body);
      return false;
    }
    if (scope === "notify") {
      console.log(
        `[cron] notify ${body?.day ?? ""}: ${body?.sent ?? 0} gesendet, ${body?.failed ?? 0} fehlgeschlagen, ${body?.removed ?? 0} abgelaufen (${ms} ms)`
      );
      return true;
    }
    console.log(
      `[cron] ${scope}: ${body?.changedDates?.length ?? 0} Tage, ${body?.changedMealIds?.length ?? 0} Gerichte geändert, ${body?.images?.created ?? 0} neue Bilder (${ms} ms)`
    );
    return true;
  } catch (error) {
    console.error(`[cron] ${scope}: failed`, error);
    return false;
  }
}

/**
 * @param {{ baseUrl: string, token: string, timeZone?: string }} options
 */
export function startCron({ baseUrl, token, timeZone = TIME_ZONE }) {
  const jobs = SCHEDULES.map(({ cron, scope }) =>
    CronJob.from({
      cronTime: cron,
      onTick: () => triggerSync({ baseUrl, token, scope }),
      start: true,
      timeZone,
      // läuft ein Sync noch, wird der nächste Termin übersprungen
      waitForCompletion: true,
    })
  );
  for (const [i, job] of jobs.entries()) {
    console.log(
      `[cron] ${SCHEDULES[i].scope.padEnd(8)} "${SCHEDULES[i].cron}" → nächster Lauf ${job.nextDate().toISO()}`
    );
  }
  return {
    jobs,
    stop: () => {
      for (const job of jobs) {
        job.stop();
      }
    },
  };
}
