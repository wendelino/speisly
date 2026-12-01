import type { Locale } from "@/i18n/locales";
import { feedback } from "@/lib/db/schema/feedback";
import { genId } from "@/lib/db/utils";
import { notifyAdmins } from "./admin-notify";
import { db } from "./db";
import { logError } from "./log";

/**
 * Speichert Feedback bzw. eine Kontaktanfrage. Die Meldung an die Admins
 * (Telegram + Push, src/server/admin-notify.ts) läuft im Hintergrund: Schlägt
 * sie fehl, ist die Nachricht trotzdem gespeichert und der Nutzer bekommt
 * keinen Fehler angezeigt. `locale`:
 * Sprache der Seite, gespeichert als Kontext (in welcher Sprache antworten).
 */
export async function saveFeedback({
  message,
  email,
  type = "feedback",
  locale = null,
}: {
  message: string;
  email?: string;
  type?: "contact" | "feedback";
  locale?: Locale | null;
}): Promise<void> {
  await db
    .insert(feedback)
    .values({ id: genId(), message, email, type, locale });

  const label = type === "contact" ? "Kontaktanfrage" : "Feedback";
  const from = email ? ` von ${email}` : "";
  const language = locale ? ` [${locale}]` : "";
  notifyAdmins({
    title: `${label}${from}${language}`,
    body: message,
    url: "/admin/feedback",
  }).catch((error: unknown) => {
    logError({
      message: "Failed to notify admins about feedback",
      ctx: { error },
      source: "feedback",
      notify: false,
    });
  });
}
