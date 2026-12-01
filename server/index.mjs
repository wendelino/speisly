/**
 * Produktionsstart (`bun run start`):
 *
 * - startet den Astro-Server (`@astrojs/node`, Build in dist/) mit eigenem
 *   HTTP-Server, damit Antworten komprimiert werden (./compress.mjs)
 * - synchronisiert nach dem Start heute bis +7 Tage (Daten und Bildvarianten)
 *   und wärmt danach die wichtigsten Seiten vor (der Route Cache lebt im
 *   Speicher und ist nach jedem Neustart leer)
 * - registriert die Cron-Jobs für den Daten-Sync (./cron.mjs)
 * - leitet beim Einstieg von außen in die Sprache des Besuchers um, noch vor
 *   dem Route Cache (./locale-redirect.mjs)
 * - setzt Sicherheits-Header (CSP, HSTS …) auf jede Antwort, in einer
 *   Testumgebung (PREVIEW=true) auch noindex (./security-headers.mjs)
 *
 * Umgebung: alle Variablen aus env-schema.mjs werden vor dem Start geprüft
 * (fehlt eine Pflichtangabe: Exit-Code 1). Dazu PORT (Default 4321), HOST
 * (Default 0.0.0.0) und CRON_DISABLED=1, das Cron und den Start-Sync
 * abschaltet (z. B. für eine zweite Instanz oder lokale Tests).
 *
 * API_BEARER_TOKEN (Schutz für /api/sync und /api/notify) wird nicht
 * konfiguriert: Jeder Start erzeugt ein zufälliges und schreibt es ins Log,
 * Cron und Start-Sync nutzen es, für manuelle Aufrufe steht es im Log.
 */
import { randomBytes } from "node:crypto";
import http from "node:http";
import { envSchema } from "../env-schema.mjs";
import { createCompression } from "./compress.mjs";
import { startCron, triggerSync } from "./cron.mjs";
import { exitOnInvalidEnv } from "./env.mjs";
import { localeRedirect } from "./locale-redirect.mjs";
import { securityHeaders } from "./security-headers.mjs";

// pro Prozess ein neues Token (ein gesetzter Wert wird bewusst überschrieben);
// muss vor dem Import des Handlers stehen, astro:env liest process.env
const token = randomBytes(32).toString("base64url");
process.env.API_BEARER_TOKEN = token;

// vor allem anderen: ohne gültige Umgebung gar nicht erst starten
exitOnInvalidEnv(envSchema, process.env);

// Der Standalone-Server des Adapters soll nicht selbst starten, wir nutzen
// seinen Handler (statische Dateien + SSR) in unserem Server
process.env.ASTRO_NODE_AUTOSTART = "disabled";
// Pfad als Variable: `bun build` (Dockerfile) bündelt dieses Script nach
// start/, der Astro-Build bleibt daneben in dist/ und wird nicht mitgebündelt
const entry = new URL("../dist/server/entry.mjs", import.meta.url).href;
const { handler } = await import(entry);

const port = Number(process.env.PORT || 4321);
const host = process.env.HOST || "0.0.0.0";
const localHost = host === "0.0.0.0" || host === "::" ? "127.0.0.1" : host;
const baseUrl = `http://${localHost.includes(":") ? `[${localHost}]` : localHost}:${port}`;
// der Sync-Endpoint wärmt über PORT vor (src/server/sync-endpoint.ts)
process.env.PORT = String(port);

// Astros Route Cache verwendet den Origin der Request-URL als Teil des
// Schlüssels. Ohne `security.allowedDomains` ignoriert Astro Host und
// X-Forwarded-* und baut die URL immer als http://localhost:<port>: Pre-Warm,
// Cron und Besucher landen so im selben Eintrag, und kein Client kann über
// einen gefälschten Host eigene Einträge anlegen. Wer allowedDomains setzt,
// muss den Host hier wieder vereinheitlichen (`req.headers.host = …`).
// Absolute URLs kommen aus SITE_URL, nie aus der Request-URL.

// Dateien aus public/ haben keinen Hash im Namen; der Adapter liefert sie mit
// `max-age=0` aus, was der Browser bei jedem Seitenaufruf neu prüft. Icons
// und Manifest ändern sich praktisch nie: ein Tag frisch, danach im
// Hintergrund neu (`send` übernimmt einen schon gesetzten Header).
const PUBLIC_FILES =
  /^\/(favicon\.ico|apple-touch-icon\.png|logo_full\.png|manifest\.webmanifest|icons\/[\w-]+\.png)(\?|$)/;
const PUBLIC_CACHE_CONTROL =
  "public, max-age=86400, stale-while-revalidate=604800";

// CSP, HSTS, Framing; in der Testumgebung (PREVIEW=true) zusätzlich noindex
const SECURITY_HEADERS = Object.entries(
  securityHeaders({
    siteUrl: process.env.SITE_URL ?? "",
    umamiScriptUrl: process.env.UMAMI_SCRIPT_URL,
    preview: process.env.PREVIEW === "true",
  })
);

const compression = createCompression();
const server = http.createServer((req, res) => {
  for (const [name, value] of SECURITY_HEADERS) {
    res.setHeader(name, value);
  }
  const location = localeRedirect(req, process.env.SITE_URL);
  if (location) {
    res.writeHead(302, { Location: location, "Cache-Control": "no-store" });
    res.end();
    return;
  }
  if (PUBLIC_FILES.test(req.url ?? "")) {
    res.setHeader("Cache-Control", PUBLIC_CACHE_CONTROL);
  }
  compression(req, res, () => handler(req, res));
});
server.keepAliveTimeout = 65_000;

/** @type {{ stop: () => void } | undefined} */
let cron;

server.listen(port, host, () => {
  console.log(`[server] listening on http://${host}:${port}`);
  console.log(`[server] API_BEARER_TOKEN=${token}`);
  if (process.env.CRON_DISABLED === "1") {
    console.log("[server] CRON_DISABLED=1: kein Cron, kein Start-Sync");
    return;
  }
  // Sync heute…+7 und Pre-Warm im Hintergrund, der Server nimmt sofort Anfragen an
  triggerSync({ baseUrl, token, scope: "week" });
  cron = startCron({ baseUrl, token });
});

let shuttingDown = false;
function shutdown(/** @type {string} */ signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  console.log(`[server] ${signal}: fahre herunter`);
  cron?.stop();
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  // laufende Requests bekommen 10 s
  setTimeout(() => process.exit(0), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
