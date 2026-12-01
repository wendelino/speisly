import { eq } from "drizzle-orm";
import { adminPushSubscription } from "@/lib/db/schema/schema";
import { genId } from "@/lib/db/utils";
import { db } from "./db";
import { sendTelegramMessage } from "./telegram";
import { deliverPush, pushEnabled } from "./web-push";

/**
 * Meldungen an die Admins: per Telegram und per Web-Push an alle Geräte, die
 * im Admin-Bereich „Push-Meldungen“ eingeschaltet haben.
 *
 * Ruft nie `logError` auf: ein fehlgeschlagener Push würde sonst wieder
 * gemeldet (Schleife). Push-Fehler landen nur in der Konsole, abgelaufene
 * Abos (404/410) werden gelöscht. Telegram-Fehler werfen.
 */

export type AdminNoticeAction = {
  /** `approved` / `rejected`: im Service Worker per POST /api/moderate */
  action: string;
  title: string;
  token: string;
};

export type AdminNotice = {
  title: string;
  body: string;
  /** Ziel beim Antippen */
  url: string;
  /** gleiche `tag` ersetzt die vorige Benachrichtigung statt zu stapeln */
  tag?: string;
  actions?: AdminNoticeAction[];
};

export async function notifyAdmins(notice: AdminNotice): Promise<void> {
  const push = sendAdminPush(notice).catch((error: unknown) => {
    console.error("[admin-notify] push failed", error);
  });
  try {
    await sendTelegramMessage(
      notice.body ? `${notice.title}\n${notice.body}` : notice.title
    );
  } finally {
    await push;
  }
}

/**
 * Push-Nachrichten dürfen verschlüsselt nur rund 4 KB groß sein, und die
 * Benachrichtigung zeigt ohnehin nur wenige Zeilen. Telegram bekommt den
 * vollen Text.
 */
const PUSH_BODY_LENGTH = 300;

function pushBody(body: string): string {
  return body.length > PUSH_BODY_LENGTH
    ? `${body.slice(0, PUSH_BODY_LENGTH - 1)}…`
    : body;
}

/** Endpoints werden beim Abonnieren geprüft (Action `admin.pushSubscribe`) */
async function sendAdminPush(notice: AdminNotice): Promise<void> {
  if (!pushEnabled) {
    return;
  }
  const subs = await db.select().from(adminPushSubscription);
  const payload = JSON.stringify({ ...notice, body: pushBody(notice.body) });
  await Promise.all(
    subs.map(async (sub) => {
      const result = await deliverPush(sub, payload, {
        ttl: 24 * 3600,
        urgency: "high",
      });
      if (result.outcome === "expired") {
        await removeAdminSubscription(sub.endpoint);
      } else if (result.outcome === "failed") {
        console.error(
          "[admin-notify] push failed",
          result.status,
          result.error
        );
      }
    })
  );
}

export type AdminSubscriptionInput = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export async function upsertAdminSubscription(
  input: AdminSubscriptionInput,
  adminSub: string
): Promise<void> {
  const values = {
    p256dh: input.keys.p256dh,
    auth: input.keys.auth,
    adminSub,
  };
  await db
    .insert(adminPushSubscription)
    .values({ id: genId(), endpoint: input.endpoint, ...values })
    .onConflictDoUpdate({
      target: adminPushSubscription.endpoint,
      set: values,
    });
}

export async function removeAdminSubscription(endpoint: string): Promise<void> {
  await db
    .delete(adminPushSubscription)
    .where(eq(adminPushSubscription.endpoint, endpoint));
}
