import {
  LEGAL_ADDRESS,
  LEGAL_NAME,
  OIDC_ISSUER,
  SITE_URL,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID,
  UMAMI_SCRIPT_URL,
  UMAMI_WEBSITE_ID,
} from "astro:env/server";
import { adminAuth } from "./admin";
import { aiConfig } from "./ai-config";
import { translateConfig } from "./translations";
import { pushEnabled } from "./web-push";

/**
 * Stand der Umgebung für die Admin-Übersicht: welche optionalen Dienste
 * eingerichtet sind. Zeigt nur Hosts und Namen, nie Tokens oder Schlüssel.
 */
export type EnvStatusItem = {
  label: string;
  active: boolean;
  /** z. B. Host oder Modell, ohne Geheimnisse */
  detail?: string;
  /** Was passiert, wenn aus */
  offHint: string;
};

const host = (url: string | undefined) => {
  if (!url) {
    return;
  }
  try {
    return new URL(url).host;
  } catch {
    return;
  }
};

export function envStatus(): EnvStatusItem[] {
  // Nicht im Astro-Schema: server/index.mjs liest es selbst, derselbe Prozess
  const cronDisabled = process.env.CRON_DISABLED === "1";
  return [
    {
      label: "Cron & Start-Sync",
      active: !cronDisabled,
      detail: cronDisabled ? "CRON_DISABLED=1" : undefined,
      offHint: "kein automatischer Sync, kein Pre-Warm, keine Favoriten-Pushes",
    },
    {
      label: "KI-Zuordnung",
      active: aiConfig !== null,
      detail: aiConfig
        ? `${aiConfig.model} · ${host(aiConfig.url)}`
        : undefined,
      offHint: "Grenzfälle werden ohne KI zu neuen Gerichten",
    },
    {
      label: "KI-Übersetzung",
      active: translateConfig !== null,
      detail: translateConfig
        ? `${translateConfig.model} · ${host(translateConfig.url)}`
        : undefined,
      offHint: "Gerichtsnamen bleiben in allen Sprachen deutsch",
    },
    {
      label: "Telegram-Alarme",
      active: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID),
      offHint: "keine Alarme bei Sync-Fehlern",
    },
    {
      label: "Web-Push",
      // ungültige VAPID-Angaben schalten Push ab (web-push.ts)
      active: pushEnabled,
      offHint: "keine Push-Meldungen an Nutzer und Admins",
    },
    {
      label: "Analytics (Umami)",
      active: Boolean(
        UMAMI_SCRIPT_URL && UMAMI_WEBSITE_ID && import.meta.env.PROD
      ),
      detail: host(UMAMI_SCRIPT_URL),
      offHint: import.meta.env.PROD
        ? "kein Tracking"
        : "nur im Production-Build",
    },
    {
      label: "Verantwortlicher",
      active: Boolean(LEGAL_NAME && LEGAL_ADDRESS),
      detail: LEGAL_NAME,
      offHint: "Datenschutzerklärung zeigt nur das Kontaktformular",
    },
    {
      label: "Admin-Login",
      // Issuer, Client-ID und Secret (server/admin.ts)
      active: adminAuth !== null,
      detail: host(OIDC_ISSUER),
      offHint: "/admin abgeschaltet",
    },
    {
      label: "Website",
      active: true,
      detail: host(SITE_URL),
      offHint: "",
    },
  ];
}
