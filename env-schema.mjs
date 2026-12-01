// @ts-check
/**
 * Umgebungsvariablen: eine Liste für Astro (`env.schema` in astro.config.mjs,
 * Zugriff über `astro:env/server`) und für den Start (server/index.mjs prüft
 * sie, bevor der Server Anfragen annimmt). Astro selbst prüft erst beim
 * ersten Zugriff, der Server würde sonst starten und mit 500 antworten.
 *
 * Alle Werte werden erst zur Laufzeit gelesen, keiner beim Build: Ein Image
 * läuft so unverändert in Produktion und Preview. Vorlage: `.env.example`.
 *
 * Pflicht ist alles ohne `optional`/`default`; fehlt etwas, startet der Server
 * nicht. Optionale Dienste (Telegram, Web-Push, Umami, Admin-Login, KI) sind
 * ohne ihre Werte einfach abgeschaltet; ohne LEGAL_* nennt /datenschutz nur
 * das Kontaktformular.
 *
 * Bewusst ohne Import aus `astro/config` (`envField` liefert dieselben
 * Objekte), damit der Start nicht Astros Konfigurations-Code lädt.
 */

/**
 * @param {{ optional?: boolean, default?: string, url?: boolean, startsWith?: string }} [options]
 * @returns {{ type: "string", context: "server", access: "secret", optional?: boolean, default?: string, url?: boolean, startsWith?: string }}
 */
const secret = (options = {}) => ({
  type: "string",
  context: "server",
  access: "secret",
  ...options,
});

/** Speiseplan-API, per `MEINE_MENSA_API_URL` überschreibbar */
export const DEFAULT_MEINE_MENSA_API_URL = "https://meine-mensa.de/api";
/** Mediathek der Gerichtsbilder, per `IMAGE_SOURCE_URL` überschreibbar */
export const DEFAULT_IMAGE_SOURCE_URL = "https://meine-mensa.de/mediathek/";
/** „Mehr zu Inhaltsstoffen und Allergenen“, per `ALLERGEN_INFO_URL` überschreibbar */
export const DEFAULT_ALLERGEN_INFO_URL =
  "https://studentenwerk-halle.de/mensen-cafebars/kennzeichnungspflichtige-zusatzstoffe-und-allergene";

export const envSchema = {
  // Öffentliche Basis-URL, z. B. https://speisly.de oder die eines Previews:
  // absolute URLs (OpenGraph), OIDC-Redirects, Origin-Prüfung, Analytics-Domain
  SITE_URL: secret({ url: true, startsWith: "http" }),
  DATABASE_URL: secret(),
  JWT_SECRET: secret(),
  // Geheimer Schlüssel für IP-Hashes (HMAC-SHA-256, src/server/user.ts), z. B.
  // `openssl rand -base64 32`. Fest lassen: Ein neuer Wert macht alte Hashes
  // unvergleichbar. Ohne Schlüssel wäre der Hash per Ausprobieren umkehrbar.
  IP_HASH_SECRET: secret(),
  // Schutz für /api/sync und /api/notify: setzt server/index.mjs bei jedem
  // Start zufällig (steht im Log). Ohne Wert (astro dev) lehnen beide ab.
  API_BEARER_TOKEN: secret({ optional: true }),
  // Basis-URL der Speiseplan-API mit /api (z. B. für einen Mock beim Testen)
  MEINE_MENSA_API_URL: secret({
    url: true,
    default: DEFAULT_MEINE_MENSA_API_URL,
  }),
  // Nur Bilder unter dieser URL lädt der Sync (Origin + Pfad-Präfix der
  // Mediathek, src/server/images/store.ts)
  IMAGE_SOURCE_URL: secret({
    url: true,
    startsWith: "https://",
    default: DEFAULT_IMAGE_SOURCE_URL,
  }),
  // Bildvarianten aus dem Sync (persistentes Volume in Produktion)
  IMAGE_DIR: secret({ default: "./data/img" }),
  // „Mehr zu Inhaltsstoffen und Allergenen“ auf der Detailseite
  ALLERGEN_INFO_URL: secret({
    url: true,
    default: DEFAULT_ALLERGEN_INFO_URL,
  }),

  // Telegram (Alarme des Syncs, Fehler): ohne beide Werte abgeschaltet
  TELEGRAM_BOT_TOKEN: secret({ optional: true }),
  TELEGRAM_CHAT_ID: secret({ optional: true }),

  // Admin-Bereich (/admin): Login über den eigenen OIDC-Provider. Ohne
  // Issuer, Client-ID und Secret ist /admin abgeschaltet (src/server/admin.ts).
  OIDC_ISSUER: secret({ url: true, optional: true }),
  OIDC_CLIENT_ID: secret({ optional: true }),
  OIDC_CLIENT_SECRET: secret({ optional: true }),
  // Nur Mitglieder dieser Gruppe (Claim `groups`) kommen hinein
  ADMIN_GROUP: secret({ default: "speisly-admin" }),

  // Web-Push (Favorit morgen auf dem Plan, Admin-Meldungen). Schlüssel:
  // `bunx web-push generate-vapid-keys`. Ohne beide Schlüssel abgeschaltet.
  // Den öffentlichen gibt der Server im HTML an den Browser weiter
  // (lib/public-config.ts), er steht nicht im Bundle.
  VAPID_PUBLIC_KEY: secret({ optional: true }),
  VAPID_PRIVATE_KEY: secret({ optional: true }),
  // Kontakt für Push-Dienste (mailto: oder https:), Default SITE_URL
  VAPID_SUBJECT: secret({ optional: true }),

  // Verantwortlicher für Datenschutzerklärung (und später Impressum). Ohne
  // Name und Anschrift zeigt /datenschutz nur das Kontaktformular.
  // LEGAL_ADDRESS: eine Zeile, Teile mit Komma, z. B. „c/o …, Straße 1, 06108 Halle (Saale)“
  LEGAL_NAME: secret({ optional: true }),
  LEGAL_ADDRESS: secret({ optional: true }),
  LEGAL_EMAIL: secret({ optional: true }),

  // KI für die Zuordnung von Gerichtsnamen im Graubereich
  // (src/server/pipeline/dish/ai.ts): OpenAI-kompatible API, Basis-URL
  // (z. B. https://…/v1) oder gleich …/chat/completions. Ohne URL und Token
  // aus; dann zählen nur exakte Treffer und Tippfehler. Gesendet werden nur
  // Gerichtsnamen.
  AI_API_URL: secret({ url: true, startsWith: "http", optional: true }),
  AI_API_TOKEN: secret({ optional: true }),
  AI_MODEL: secret({ default: "mistralai/Mistral-Small-4-119B-2603" }),
  // Modell für die Übersetzung der Gerichtsnamen (src/server/translations),
  // gleicher Zugang wie AI_MODEL. Gemma 4 übersetzt Arabisch und Chinesisch
  // deutlich besser als Mistral Small.
  AI_TRANSLATE_MODEL: secret({ default: "google/gemma-4-31B-it" }),

  // Analytics (Umami, nur im Production-Build). Ohne Script-URL oder
  // Website-ID kein Tracking. Gezählt wird nur auf dem Host von SITE_URL.
  UMAMI_SCRIPT_URL: secret({ url: true, optional: true }),
  UMAMI_WEBSITE_ID: secret({ optional: true }),

  // Testumgebung (`true`/`false`): nicht in Suchmaschinen (X-Robots-Tag
  // noindex auf jeder Antwort, keine Sitemap in robots.txt) und kein Umami,
  // damit Testbesuche nicht in der echten Statistik landen. Beim Livegang
  // entfernen.
  PREVIEW: /** @type {const} */ ({
    type: "boolean",
    context: "server",
    access: "secret",
    default: false,
  }),
};
