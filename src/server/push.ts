import { and, arrayOverlaps, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { count, fmt, i18nFor } from "@/i18n";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/locales";
import { toUtcDate } from "@/lib/dates";
import { mensa, mensaMeal, pushSubscription } from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import { formatDay } from "@/lib/format";
import { db } from "./db";
import { logError } from "./log";
import { toFavoriteKeys } from "./queries/favorites";
import { dishHash, translatedNames } from "./translations/localize";
import {
  isPushEndpoint,
  pushEnabled,
  SEND_TIMEOUT_MS,
  sendWebPush,
} from "./web-push";

/**
 * Web-Push für Favoriten: Abos verwalten und abends benachrichtigen, wenn
 * ein Lieblingsgericht am nächsten Tag auf dem Plan steht (POST /api/notify,
 * Cron in server/cron.mjs). Favoriten sind Gerichtsschlüssel
 * (src/server/pipeline/dish/key.ts). Ohne VAPID-Schlüssel abgeschaltet.
 * Texte, Link und Gerichtsnamen (src/server/translations) in der Sprache
 * des Abos (`locale`, Namespace `push`).
 */

export type SubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  /** Gerichtsschlüssel (von älteren Seiten noch Gericht-IDs) */
  favorites: string[];
  mensaIds: string[];
  /** Sprache der Seite beim Abonnieren bzw. letzten Abgleich */
  locale: Locale;
};

/** Legt ein Abo an oder aktualisiert Schlüssel, Favoriten, Mensen und Sprache */
export async function upsertSubscription(input: SubscriptionInput) {
  const values = {
    p256dh: input.keys.p256dh,
    auth: input.keys.auth,
    favorites: await toFavoriteKeys(input.favorites),
    mensaIds: [...new Set(input.mensaIds)],
    locale: input.locale,
  };
  await db
    .insert(pushSubscription)
    .values({ id: genId(), endpoint: input.endpoint, ...values })
    .onConflictDoUpdate({ target: pushSubscription.endpoint, set: values });
}

export async function deleteSubscription(endpoint: string): Promise<void> {
  await db
    .delete(pushSubscription)
    .where(eq(pushSubscription.endpoint, endpoint));
}

type Serving = {
  dishKey: string;
  /** Text der Ausgabe an diesem Tag */
  mealName: string;
  /** übersetzte Namen: Sprache → Name (fehlt eine, gilt `mealName`) */
  names?: Map<string, string>;
  mensaId: string;
  mensaName: string;
};

type Subscriber = {
  id: string;
  favorites: string[];
  mensaIds: string[];
  /** aus der DB; unbekannte Werte gelten als Deutsch */
  locale: string;
};

export type Notification = {
  subscriptionId: string;
  title: string;
  body: string;
  url: string;
};

/**
 * Baut je Abo höchstens eine Benachrichtigung: Favoriten, die am Tag in einer
 * der gewählten Mensen (leer = alle) angeboten werden, in der Sprache des
 * Abos. `tomorrow`: „Morgen gibt’s …“ statt „Am Freitag gibt’s …“. Pure
 * Funktion.
 */
export function buildNotifications(
  subscribers: Subscriber[],
  servings: Serving[],
  day: string,
  { tomorrow }: { tomorrow: boolean }
): Notification[] {
  const notifications: Notification[] = [];
  for (const sub of subscribers) {
    const locale = isLocale(sub.locale) ? sub.locale : DEFAULT_LOCALE;
    const { t, href } = i18nFor(locale);
    const texts = t.push.favorites;
    const favorites = new Set(sub.favorites);
    const mensen = new Set(sub.mensaIds);
    // je Gerichtsschlüssel die Mensen sammeln
    const matches = new Map<string, { name: string; mensen: string[] }>();
    for (const serving of servings) {
      if (
        !favorites.has(serving.dishKey) ||
        (mensen.size > 0 && !mensen.has(serving.mensaId))
      ) {
        continue;
      }
      const entry = matches.get(serving.dishKey) ?? {
        name: serving.names?.get(locale) ?? serving.mealName,
        mensen: [],
      };
      if (!entry.mensen.includes(serving.mensaName)) {
        entry.mensen.push(serving.mensaName);
      }
      matches.set(serving.dishKey, entry);
    }
    if (matches.size === 0) {
      continue;
    }
    const [first, ...rest] = [...matches.values()];
    const params = { name: first.name, mensen: first.mensen.join(", ") };
    let body = fmt(texts.body, params);
    if (rest.length === 1) {
      body = fmt(texts.bodyAndOne, { ...params, other: rest[0].name });
    } else if (rest.length > 1) {
      body = count(texts.bodyAndMore, rest.length, locale, params);
    }
    notifications.push({
      subscriptionId: sub.id,
      title: tomorrow
        ? count(texts.titleTomorrow, matches.size, locale)
        : count(texts.titleOnDay, matches.size, locale, {
            weekday: formatDay(day, "weekday", locale),
          }),
      body,
      url: href(`/day/${day}`),
    });
  }
  return notifications;
}

export type NotifyResult = {
  day: string;
  subscribers: number;
  sent: number;
  failed: number;
  removed: number;
};

/**
 * Benachrichtigt alle Abos, deren Favoriten am `day` angeboten werden. Jedes
 * Abo höchstens einmal für denselben Tag (`last_notified_for`), abgelaufene Abos
 * (404/410 vom Push-Dienst) werden gelöscht.
 */
export async function notifyFavorites(
  day: string,
  { tomorrow }: { tomorrow: boolean }
): Promise<NotifyResult> {
  const result: NotifyResult = {
    day,
    subscribers: 0,
    sent: 0,
    failed: 0,
    removed: 0,
  };
  if (!pushEnabled) {
    return result;
  }

  const rows = await db
    .select({
      dishKey: mensaMeal.dishKey,
      mealName: mensaMeal.name,
      subtitle: mensaMeal.subtitle,
      mensaId: mensa.id,
      mensaName: mensa.name,
    })
    .from(mensaMeal)
    .innerJoin(mensa, eq(mensaMeal.mensaId, mensa.id))
    .where(eq(mensaMeal.date, toUtcDate(day)))
    .orderBy(mensa.name, mensaMeal.name);
  if (rows.length === 0) {
    return result;
  }
  // Übersetzungen der Namen in allen Sprachen auf einmal (jedes Abo hat seine)
  const texts = rows.map((row) => ({
    name: row.mealName,
    subtitle: row.subtitle,
  }));
  const names = await translatedNames(texts);
  const servings: Serving[] = rows.map(({ subtitle, ...row }) => ({
    ...row,
    names: names.get(dishHash({ name: row.mealName, subtitle })),
  }));
  const dishKeys = [...new Set(servings.map((s) => s.dishKey))];

  const subscribers = await db
    .select({
      id: pushSubscription.id,
      endpoint: pushSubscription.endpoint,
      p256dh: pushSubscription.p256dh,
      auth: pushSubscription.auth,
      favorites: pushSubscription.favorites,
      mensaIds: pushSubscription.mensaIds,
      locale: pushSubscription.locale,
    })
    .from(pushSubscription)
    .where(
      and(
        arrayOverlaps(pushSubscription.favorites, dishKeys),
        or(
          isNull(pushSubscription.lastNotifiedFor),
          // je Tag nur einmal; ein manueller Lauf für einen späteren Tag
          // blockiert die regulären davor nicht
          ne(pushSubscription.lastNotifiedFor, day)
        )
      )
    );
  result.subscribers = subscribers.length;

  const byId = new Map(subscribers.map((sub) => [sub.id, sub]));
  const notifications = buildNotifications(subscribers, servings, day, {
    tomorrow,
  });

  const delivered: string[] = [];
  const expired: string[] = [];
  // in kleinen Gruppen senden, damit kein Push-Dienst geflutet wird
  for (let i = 0; i < notifications.length; i += 10) {
    await Promise.all(
      notifications.slice(i, i + 10).map(async (notification) => {
        const sub = byId.get(notification.subscriptionId);
        if (!sub) {
          return;
        }
        // Altbestand vor der Prüfung in push.subscribe: nie fremde Hosts
        if (!isPushEndpoint(sub.endpoint)) {
          expired.push(sub.id);
          return;
        }
        try {
          await sendWebPush(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            JSON.stringify({
              title: notification.title,
              body: notification.body,
              url: notification.url,
              tag: `favorites-${day}`,
            }),
            { TTL: 12 * 3600, urgency: "normal", timeout: SEND_TIMEOUT_MS }
          );
          delivered.push(sub.id);
        } catch (error) {
          const status = (error as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            expired.push(sub.id);
          } else {
            result.failed += 1;
            logError({
              message: "Push notification failed",
              ctx: { status, error },
              source: "push",
              notify: false,
            });
          }
        }
      })
    );
  }

  if (delivered.length > 0) {
    await db
      .update(pushSubscription)
      .set({ lastNotifiedFor: day })
      .where(inArray(pushSubscription.id, delivered));
  }
  if (expired.length > 0) {
    await db
      .delete(pushSubscription)
      .where(inArray(pushSubscription.id, expired));
  }
  result.sent = delivered.length;
  result.removed = expired.length;
  return result;
}
