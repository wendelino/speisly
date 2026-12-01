import { actions } from "astro:actions";
import { clientI18n } from "@/i18n/client";
import { MENSA_COOKIE, readJsonListCookie } from "./cookies";
import { readFavorites } from "./favorites";
import { migrateFavorites } from "./favorites-migrate";
import {
  pushSupport,
  subscribe,
  subscriptionKeys,
  unsubscribe,
} from "./push-shared";
import { registerServiceWorker } from "./service-worker";

/**
 * Web-Push im Browser: Benachrichtigung, wenn ein Favorit morgen auf dem
 * Speiseplan steht (Versand: src/server/push.ts). Das Abo samt Favoriten und
 * gewählten Mensen liegt auf dem Server und wird bei Änderungen
 * aktualisiert. Die Sprache der Seite geht mit: Darin schreibt der Server
 * die Benachrichtigungen.
 */

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (pushSupport() !== "supported") {
    return null;
  }
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

async function save(subscription: PushSubscription): Promise<boolean> {
  // alte Favoriten (Gericht-IDs) erst umrechnen, sonst gingen sie verloren
  await migrateFavorites();
  const { data, error } = await actions.push.subscribe({
    ...subscriptionKeys(subscription),
    favorites: readFavorites(),
    // Mensa-Auswahl aus dem Filter-Cookie (leer = alle)
    mensaIds: readJsonListCookie(MENSA_COOKIE),
    locale: clientI18n().locale,
  });
  return Boolean(data?.success) && !error;
}

export type EnableResult = "enabled" | "denied" | "unsupported" | "error";

/** Fragt nach Erlaubnis, abonniert und speichert das Abo */
export async function enablePush(): Promise<EnableResult> {
  if (pushSupport() !== "supported") {
    return "unsupported";
  }
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return "denied";
  }
  try {
    const registration = await registerServiceWorker();
    if (!registration) {
      return "unsupported";
    }
    const subscription = await subscribe(registration);
    return (await save(subscription)) ? "enabled" : "error";
  } catch (error) {
    console.error("Push subscribe failed:", error);
    return "error";
  }
}

/** Abo beenden, erst auf dem Server (push-shared.ts `unsubscribe`) */
export async function disablePush(): Promise<boolean> {
  return unsubscribe(await currentSubscription(), (endpoint) =>
    actions.push.unsubscribe({ endpoint })
  );
}

const SYNC_DELAY_MS = 400;
let syncTimer: ReturnType<typeof setTimeout> | undefined;

async function runSync(): Promise<void> {
  syncTimer = undefined;
  const subscription = await currentSubscription().catch(() => null);
  if (subscription) {
    await save(subscription).catch(() => false);
  }
}

/**
 * Favoriten/Mensen eines bestehenden Abos aktualisieren (nach Änderungen).
 * Kurz verzögert und gebündelt: mehrere Klicks hintereinander ergeben einen
 * Aufruf (Rate-Limit, geteilte IPs im Campus-WLAN). Verlässt jemand die
 * Seite vorher, wird sofort gesendet.
 */
export function syncPush(): void {
  if (syncTimer === undefined) {
    window.addEventListener(
      "pagehide",
      () => {
        if (syncTimer !== undefined) {
          clearTimeout(syncTimer);
          runSync();
        }
      },
      { once: true }
    );
  }
  clearTimeout(syncTimer);
  syncTimer = setTimeout(runSync, SYNC_DELAY_MS);
}
