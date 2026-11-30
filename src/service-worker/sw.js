/**
 * Speisly Service Worker (ausgeliefert als /sw.js, src/pages/sw.js.ts setzt
 * die Version ein). Plain JS ohne Imports, läuft so wie er ist im Browser.
 *
 * Offline-Modus:
 *  - Seiten (Speisepläne, Gerichte): Network-first mit Timeout, bei
 *    fehlendem Netz die zuletzt geladene Fassung, sonst die Offline-Seite in
 *    der Sprache der Seite (/offline, /en/offline …)
 *  - /_astro/* (Dateinamen mit Hash): Cache-first
 *  - /img/* (Gerichtsbilder): Cache-first, begrenzt
 *  - „warm“ (Nachricht der Seite, lib/service-worker.ts): heute und die
 *    nächsten Tage samt CSS/JS vorhalten, höchstens stündlich, in der
 *    Sprache der Seite (dazu ihre Offline-Seite)
 *
 * Sprachen: Deutsch ohne Präfix, alle anderen mit (`/en/day/…`, src/i18n).
 * Die Regeln unten gelten für den Pfad ohne Präfix. Texte zeigt der Service
 * Worker selbst nicht, die Benachrichtigungen kommen fertig vom Server.
 *
 * Push: zeigt Benachrichtigungen zu Favoriten (src/server/push.ts) und
 * öffnet beim Antippen den Speiseplan des Tages. Admin-Meldungen
 * (src/server/admin-notify.ts) kommen über eine zweite Registrierung mit
 * Scope /admin/; „Freigeben“/„Ablehnen“ moderiert per POST /api/moderate.
 *
 * Nie gecacht: Actions, API, Admin, Server Islands, OG-Bilder.
 */
const VERSION = "__SW_VERSION__";
const PAGES = `speisly-pages-${VERSION}`;
const ASSETS = `speisly-assets-${VERSION}`;
const IMAGES = "speisly-images-v1";
// eigener Cache, damit `trim` der Seiten die Offline-Seite nie verdrängt
const OFFLINE = `speisly-offline-${VERSION}`;
const KEEP = [PAGES, ASSETS, IMAGES, OFFLINE];

/** Sprachen mit URL-Präfix (src/pages/sw.js.ts setzt sie ein) */
const LOCALES = "__SW_LOCALES__";
/**
 * Offline-Seiten vorab: Deutsch (ohne sie keine Installation) und Englisch
 * als Rückfall für Sprachen, deren Seite noch nicht im Cache liegt
 */
const FALLBACK_LOCALE = "en";
const OFFLINE_PATH = "/offline";
const MAX_PAGES = 40;
const MAX_IMAGES = 250;
const NETWORK_TIMEOUT_MS = 4000;
/** so viele Werktage nach heute vorhalten (am Wochenende hat keine Mensa auf) */
const WARM_DAYS = 3;
const WARM_INTERVAL_MS = 60 * 60 * 1000;
const CACHED_AT = "x-speisly-cached-at";

const SKIP = /^\/(?:_actions|api|admin|_server-islands|og|sw\.js)(?:\/|$|\.)/;
const PAGE = /^\/(?:$|day\/|meal\/|offline$|favoriten$|meine-daten$)/;
const STATIC =
  /^\/(?:favicon\.ico|apple-touch-icon\.png|manifest\.webmanifest|icons\/)/;
const ASSET_IN_HTML = /(?:href|src)="(\/_astro\/[^"]+)"/g;
const LOCALE_PREFIX = /^\/([a-z]{2})(\/.*)?$/;

/** `/en/day/x` → `{ locale: "en", path: "/day/x" }`, ohne Präfix Deutsch */
function splitLocale(pathname) {
  const match = LOCALE_PREFIX.exec(pathname);
  if (match && LOCALES.includes(match[1])) {
    return { locale: match[1], path: match[2] || "/" };
  }
  return { locale: "de", path: pathname };
}

/** Pfad in einer Sprache: `/day/x` → `/en/day/x`, `/` → `/en` */
function localize(path, locale) {
  if (!LOCALES.includes(locale)) {
    return path;
  }
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

const offlineUrl = (locale) => localize(OFFLINE_PATH, locale);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all([
        cachePage(new Request(offlineUrl("de")), OFFLINE),
        cachePage(new Request(offlineUrl(FALLBACK_LOCALE)), OFFLINE).catch(
          () => null
        ),
      ]);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("speisly-") && !KEEP.includes(name))
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "warm") {
    const locale = String(event.data.locale ?? "de");
    event.waitUntil(warm(LOCALES.includes(locale) ? locale : "de"));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  const { path } = splitLocale(url.pathname);
  if (SKIP.test(url.pathname) || SKIP.test(path)) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(page(event));
  } else if (url.pathname.startsWith("/_astro/")) {
    event.respondWith(cacheFirst(request, ASSETS));
  } else if (url.pathname.startsWith("/img/")) {
    event.respondWith(cacheFirst(request, IMAGES, MAX_IMAGES));
  } else if (STATIC.test(path)) {
    event.respondWith(cacheFirst(request, ASSETS));
  }
});

/** Navigation: Netz zuerst, nach Timeout oder ohne Netz aus dem Cache */
async function page(event) {
  const { request } = event;
  const { locale, path } = splitLocale(new URL(request.url).pathname);
  const cacheable = PAGE.test(path);
  const network = fetch(request).then(async (response) => {
    if (cacheable && isCacheable(response)) {
      await putPage(request, response.clone());
    }
    return response;
  });
  // läuft weiter, auch wenn der Cache schneller antwortet
  event.waitUntil(network.catch(() => null));

  try {
    return await withTimeout(network, cacheable ? NETWORK_TIMEOUT_MS : 0);
  } catch (error) {
    const cached = await caches.match(request, { cacheName: PAGES });
    // Bei langsamem Netz nur eine Fassung von heute zeigen (sonst wäre „/“
    // der Plan von gestern), ganz ohne Netz jede
    const timedOut = error instanceof Error && error.message === "timeout";
    if (cached && !(timedOut && !cachedToday(cached))) {
      return cached;
    }
    try {
      return await network;
    } catch {
      return cached ?? (await offlinePage(locale)) ?? Response.error();
    }
  }
}

/** Offline-Seite in der Sprache, sonst Englisch, sonst Deutsch */
async function offlinePage(locale) {
  const cache = await caches.open(OFFLINE);
  for (const candidate of [locale, FALLBACK_LOCALE, "de"]) {
    const response = await cache.match(offlineUrl(candidate));
    if (response) {
      return response;
    }
  }
  return;
}

function cachedToday(response) {
  const at = Number(response.headers.get(CACHED_AT) ?? 0);
  return at > 0 && berlinDay(0, new Date(at)) === berlinDay(0);
}

function withTimeout(promise, ms) {
  if (!ms) {
    return promise;
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function isCacheable(response) {
  return response.ok && response.type === "basic" && !response.redirected;
}

async function cacheFirst(request, cacheName, limit) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) {
    return cached;
  }
  const response = await fetch(request);
  if (isCacheable(response)) {
    await cache.put(request, response.clone());
    if (limit) {
      trim(cache, limit);
    }
  }
  return response;
}

/** Seite mit Zeitstempel ablegen (für „warm“ und die Offline-Übersicht) */
async function putPage(request, response, cacheName = PAGES) {
  const headers = new Headers(response.headers);
  headers.set(CACHED_AT, String(Date.now()));
  const body = await response.blob();
  const cache = await caches.open(cacheName);
  await cache.put(
    request,
    new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    })
  );
  if (cacheName === PAGES) {
    await trim(cache, MAX_PAGES);
  }
  return body;
}

/** Seite laden, ablegen und ihr CSS/JS mitnehmen */
async function cachePage(request, cacheName = PAGES) {
  const response = await fetch(request, { cache: "no-cache" });
  if (!isCacheable(response)) {
    return;
  }
  const body = await putPage(request, response, cacheName);
  const html = await body.text();
  const assets = [...html.matchAll(ASSET_IN_HTML)].map((match) => match[1]);
  const cache = await caches.open(ASSETS);
  await Promise.all(
    [...new Set(assets)].map(async (asset) => {
      if (!(await cache.match(asset))) {
        await cache.add(asset).catch(() => null);
      }
    })
  );
}

/** Älteste Einträge entfernen (Cache-Reihenfolge = Einfügereihenfolge) */
async function trim(cache, limit) {
  const keys = await cache.keys();
  await Promise.all(
    keys
      .slice(0, Math.max(0, keys.length - limit))
      .map((key) => cache.delete(key))
  );
}

/** `YYYY-MM-DD` in Berlin, `offset` Tage nach `from` (Default: jetzt) */
function berlinDay(offset, from = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(from);
  const date = new Date(`${parts}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

/** Die nächsten `count` Werktage nach heute (Berlin), ohne Sa/So */
function nextWeekdays(count) {
  const days = [];
  for (let offset = 1; days.length < count && offset < 14; offset++) {
    const day = berlinDay(offset);
    const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      days.push(day);
    }
  }
  return days;
}

let warming = null;

/** Speisepläne von heute und den nächsten Tagen in `locale` vorhalten */
function warm(locale) {
  warming ??= (async () => {
    try {
      // Offline-Seite dieser Sprache (Deutsch und Englisch liegen schon da)
      const offline = await caches.open(OFFLINE);
      if (!(await offline.match(offlineUrl(locale)))) {
        await cachePage(new Request(offlineUrl(locale)), OFFLINE).catch(
          () => null
        );
      }
      if (self.navigator.connection?.saveData) {
        return;
      }
      const cache = await caches.open(PAGES);
      const urls = [
        "/",
        ...nextWeekdays(WARM_DAYS).map((d) => `/day/${d}`),
      ].map((path) => localize(path, locale));
      for (const url of urls) {
        const cached = await cache.match(url);
        const at = Number(cached?.headers.get(CACHED_AT) ?? 0);
        if (Date.now() - at > WARM_INTERVAL_MS) {
          await cachePage(new Request(url)).catch(() => null);
        }
      }
    } finally {
      warming = null;
    }
  })();
  return warming;
}

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    data = { body: event.data?.text() };
  }
  // Admin-Meldungen (src/server/admin-notify.ts) können Buttons haben:
  // Titel in `actions`, die signierten Tokens bleiben in `data`
  const actions = Array.isArray(data.actions) ? data.actions : [];
  const tokens = {};
  for (const item of actions) {
    tokens[item.action] = item.token;
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Speisly", {
      body: data.body || "",
      icon: "/icons/icon-192x192.png",
      badge: "/icons/icon-192x192.png",
      tag: data.tag,
      renotify: Boolean(data.tag && actions.length > 0),
      actions: actions.map(({ action, title }) => ({ action, title })),
      data: { url: data.url || "/", tokens },
    })
  );
});

const MODERATION_RESULT = {
  approved: "Kommentar freigegeben",
  rejected: "Kommentar abgelehnt",
  changed: "Kommentar wurde inzwischen geändert – bitte im Admin prüfen",
  gone: "Kommentar gibt es nicht mehr",
  invalid: "Link abgelaufen – bitte im Admin prüfen",
};

/** Button „Freigeben“/„Ablehnen“: ohne Fenster per POST /api/moderate */
async function moderate(notification, token) {
  let text = "Das hat nicht geklappt – bitte im Admin prüfen";
  let url = notification.data?.url || "/admin/comments";
  try {
    const response = await fetch("/api/moderate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const result = await response.json().catch(() => ({}));
    const key = result.ok ? result.action : result.reason;
    text = MODERATION_RESULT[key] || text;
    if (result.ok) {
      url = "/admin/comments";
    }
  } catch {
    // offline: Hinweis unten
  }
  await self.registration.showNotification(text, {
    body: notification.body,
    icon: "/icons/icon-192x192.png",
    badge: "/icons/icon-192x192.png",
    tag: notification.tag,
    data: { url },
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const token = event.action && event.notification.data?.tokens?.[event.action];
  if (token) {
    event.waitUntil(moderate(event.notification, token));
    return;
  }
  const url = new URL(event.notification.data?.url || "/", self.location.origin)
    .href;
  event.waitUntil(
    (async () => {
      // nur eigene Fenster umleiten: `navigate` geht nur bei kontrollierten
      // Clients, sonst ein neues Fenster öffnen
      const windows = await self.clients.matchAll({ type: "window" });
      for (const client of windows) {
        try {
          // erst fokussieren (nur direkt nach dem Antippen erlaubt)
          await client.focus();
          await client.navigate(url);
          return;
        } catch {
          // nächstes Fenster versuchen
        }
      }
      await self.clients.openWindow(url);
    })()
  );
});
