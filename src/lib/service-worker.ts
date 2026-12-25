import { clientI18n } from "@/i18n/client";

/**
 * Registriert den Service Worker (/sw.js aus src/service-worker/sw.js:
 * Offline-Modus und Push-Benachrichtigungen). Im Dev-Server nicht automatisch, damit kein
 * Cache bei der Entwicklung stört; für Push wird er dort auf Anfrage
 * registriert.
 */
export async function registerServiceWorker(): Promise<
  ServiceWorkerRegistration | undefined
> {
  if (!("serviceWorker" in navigator)) {
    return;
  }
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    return await navigator.serviceWorker.ready;
  } catch (error) {
    console.error("Service worker registration failed:", error);
    return;
  }
}

/** Nach dem Laden registrieren und die Speisepläne vorhalten lassen */
export function bootServiceWorker(): void {
  if (!(import.meta.env.PROD && "serviceWorker" in navigator)) {
    return;
  }
  // heute und die nächsten Tage für offline vorhalten (sw.js „warm“), in
  // der Sprache dieser Seite samt ihrer Offline-Seite
  const warm = (worker: ServiceWorker | null | undefined) =>
    worker?.postMessage({ type: "warm", locale: clientI18n().locale });
  // Nach einem Deploy löst ein neuer Worker den alten ab und löscht dessen
  // Seiten: auch bei ihm vorhalten, sonst wäre offline bis zum nächsten Besuch leer
  navigator.serviceWorker.addEventListener("controllerchange", () =>
    warm(navigator.serviceWorker.controller)
  );
  const start = async () => warm((await registerServiceWorker())?.active);
  if (document.readyState === "complete") {
    start();
  } else {
    window.addEventListener("load", start, { once: true });
  }
}
