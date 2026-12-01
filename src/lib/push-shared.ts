import { vapidPublicKey } from "./public-config";

/**
 * Gemeinsame Teile von Favoriten-Pushes (lib/push-client.ts) und
 * Admin-Meldungen (lib/admin-push-client.ts). Ohne Abhängigkeiten zu
 * Favoriten oder Browser-Texten, damit das Admin-Bundle schlank bleibt.
 */
export type PushSupport = "supported" | "unsupported" | "not-configured";

export function pushSupport(): PushSupport {
  if (!vapidPublicKey()) {
    return "not-configured";
  }
  return "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
    ? "supported"
    : "unsupported";
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = (value + "=".repeat((4 - (value.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) {
    bytes[i] = raw.charCodeAt(i);
  }
  return bytes;
}

/** Bestehendes Abo der Registrierung oder ein neues mit dem VAPID-Schlüssel */
export async function subscribe(
  registration: ServiceWorkerRegistration
): Promise<PushSubscription> {
  return (
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(vapidPublicKey() ?? ""),
    }))
  );
}

/** Endpoint und Schlüssel, wie die Actions sie erwarten */
export function subscriptionKeys(subscription: PushSubscription) {
  const json = subscription.toJSON();
  return {
    endpoint: subscription.endpoint,
    keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" },
  };
}

/**
 * Erst auf dem Server löschen, dann im Browser abmelden: Andersherum bliebe
 * das Abo bei einem Fehler auf dem Server liegen, ohne dass der Browser es
 * noch kennt. `false`, wenn der Server nicht mitgespielt hat (dann bleibt
 * alles aktiv).
 */
export async function unsubscribe(
  subscription: PushSubscription | null | undefined,
  removeOnServer: (
    endpoint: string
  ) => Promise<{ data?: { success?: boolean } | undefined; error?: unknown }>
): Promise<boolean> {
  if (!subscription) {
    return true;
  }
  const { data, error } = await removeOnServer(subscription.endpoint).catch(
    () => ({ data: undefined, error: true })
  );
  if (error || !data?.success) {
    return false;
  }
  await subscription.unsubscribe().catch(() => false);
  return true;
}
