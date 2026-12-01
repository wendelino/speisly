// @ts-check
/**
 * Sicherheits-Header für jede Antwort des Start-Wrappers (server/index.mjs),
 * also auch für Dateien aus public/ und /_astro/*, die nicht durch die
 * Astro-Middleware laufen.
 *
 * CSP: Die Seiten haben viele Inline-Scripts (Boot-Scripts vor dem ersten
 * Paint, Konfiguration im HTML) und Inline-Styles (React, motion), deshalb
 * `'unsafe-inline'`. Was die CSP trotzdem leistet: keine Scripts, Verbindungen
 * oder Formularziele fremder Hosts (außer Umami), keine Plugins, kein
 * `<base>`, und niemand darf die Seite einbetten (`frame-ancestors`).
 * Bilder von jedem HTTPS-Host: Originale aus der Mediathek (Fallback der
 * Bildvarianten) und Profilbilder des OIDC-Providers im Admin-Bereich.
 *
 * @param {{ siteUrl: string, umamiScriptUrl?: string, preview?: boolean }} options
 * @returns {Record<string, string>}
 */
export function securityHeaders({ siteUrl, umamiScriptUrl, preview = false }) {
  const umami = !preview && umamiScriptUrl ? originOf(umamiScriptUrl) : null;
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${umami ? ` ${umami}` : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self'${umami ? ` ${umami}` : ""}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  /** @type {Record<string, string>} */
  const headers = {
    "Content-Security-Policy": csp,
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
  // Nur über HTTPS, sonst sperrt der Browser lokal http://localhost aus.
  // Ohne includeSubDomains: andere Subdomains (z. B. die Statistik) sind
  // nicht Teil dieser App.
  if (siteUrl.startsWith("https://")) {
    headers["Strict-Transport-Security"] = "max-age=31536000";
  }
  // Testumgebung: nicht in Suchmaschinen (auch nicht Bilder, Manifest …)
  if (preview) {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }
  return headers;
}

/** @param {string} url */
function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
