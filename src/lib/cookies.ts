/**
 * Cookie-Consent, gemeinsam für Browser und Server. Name und Format des
 * Cookies dürfen sich nicht ändern, sonst ist der Consent aller Nutzer weg.
 */
export const CONSENT_COOKIE = "speisly-cookie-consent";

/**
 * Mensa-Auswahl des Filters (JSON-Liste, leer = alle). Derselbe Name steht in
 * lib/filters/boot.ts (in sich geschlossen, darf nichts importieren) und in
 * der Datenschutzerklärung.
 */
export const MENSA_COOKIE = "speisly_mensa_preferences";

/** Datenschutzerklärung (Link im Consent-Dialog) */
export const PRIVACY_POLICY_PATH = "/datenschutz";
type ConsentCookie = { accepted: boolean; timestamp: string };
export type ConsentState = "pending" | "accepted" | "rejected";

const ONE_YEAR_DAYS = 365;

/** Rohwert des Cookies → Zustand. Akzeptiert JSON roh oder URI-kodiert. */
export function parseConsent(raw: string | null | undefined): ConsentState {
  if (!raw) {
    return "pending";
  }
  for (const decode of [(v: string) => v, decodeURIComponent]) {
    try {
      const data: Partial<ConsentCookie> | null = JSON.parse(decode(raw));
      if (
        typeof data?.accepted === "boolean" &&
        typeof data.timestamp === "string"
      ) {
        return data.accepted ? "accepted" : "rejected";
      }
      return "pending";
    } catch {
      // nächste Variante probieren
    }
  }
  return "pending";
}

/** Wert eines Cookies aus `document.cookie` (nur im Browser) */
export function readCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const parts = `; ${document.cookie}`.split(`; ${name}=`);
  return parts.length === 2 ? (parts.pop()?.split(";")[0] ?? null) : null;
}

/**
 * Liste von Strings aus einem JSON-Cookie (roh oder URI-kodiert), sonst leer.
 * Gleiche Logik wie `parseList` in lib/filters/boot.ts (dort in sich
 * geschlossen).
 */
export function readJsonListCookie(name: string): string[] {
  const raw = readCookie(name);
  if (!raw) {
    return [];
  }
  for (const candidate of [raw, decodeURIComponent(raw)]) {
    try {
      const value: unknown = JSON.parse(candidate);
      if (Array.isArray(value)) {
        return value.filter((v): v is string => typeof v === "string");
      }
    } catch {
      // nächste Variante
    }
  }
  return [];
}

/** Setzt ein Cookie für die ganze Seite (Format kompatibel zu bestehenden Cookies) */
export function writeCookie(name: string, value: string, days = ONE_YEAR_DAYS) {
  const expires = new Date(Date.now() + days * 86_400_000);
  const secure = location.protocol === "https:" ? ";Secure" : "";
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API ist nicht überall verfügbar
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax${secure}`;
}

export function readConsent(): ConsentState {
  return parseConsent(readCookie(CONSENT_COOKIE));
}

export function writeConsent(accepted: boolean) {
  const value: ConsentCookie = {
    accepted,
    timestamp: new Date().toISOString(),
  };
  writeCookie(CONSENT_COOKIE, JSON.stringify(value));
}
