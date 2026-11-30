import { ActionError, defineAction } from "astro:actions";
import { z } from "astro/zod";
import { and, eq } from "drizzle-orm";
import { isLocale } from "@/i18n/locales";
import { todayBerlin } from "@/lib/dates";
import { mensaMeal } from "@/lib/db/schema/schema";
import { MAX_FAVORITES } from "@/lib/favorites";
import { FEEDBACK_MESSAGE } from "@/lib/feedback";
import { REPORT_NOTE_MAX, REPORT_REASON_KEYS } from "@/lib/report-reasons";
import {
  removeAdminSubscription,
  upsertAdminSubscription,
} from "@/server/admin-notify";
import { invalidateTags } from "@/server/cache";
import { tagsForSync } from "@/server/cache-policy";
import { TAG } from "@/server/cache-tags";
import { getOwnCommentState, setCommentLike } from "@/server/comment-likes";
import { moderateComment, notifyHeldComment } from "@/server/comment-notify";
import { reportComment } from "@/server/comment-report";
import { hasConsent } from "@/server/consent";
import { db } from "@/server/db";
import { saveFeedback } from "@/server/feedback";
import { logError } from "@/server/log";
import { deleteMyData, getMyData } from "@/server/my-data";
import { aiConfig, testAi } from "@/server/pipeline/dish/ai";
import {
  type CurateError,
  type CurateResult,
  mergeDishKeys,
  splitDishText,
} from "@/server/pipeline/dish/curate";
import { deleteSubscription, upsertSubscription } from "@/server/push";
import { setErrorResolved, setFeedbackDone } from "@/server/queries/admin";
import {
  getFavoriteMeals,
  legacyFavoriteKeys,
} from "@/server/queries/favorites";
import {
  type RateLimitName,
  takeRateLimit,
  takeUserRateLimit,
} from "@/server/rate-limit";
import {
  deleteUserRating,
  getUserRating,
  upsertRating,
} from "@/server/ratings";
import { retranslate } from "@/server/translations/admin";
import {
  clearUserCookie,
  getOrCreateUser,
  getUserId,
  ipHash,
} from "@/server/user";
import { isPushEndpoint } from "@/server/web-push";

/**
 * Admin-Actions: die Middleware lässt sie nur mit Session durch
 * (src/middleware.ts), hier wird zur Sicherheit noch einmal geprüft
 */
function requireAdmin(locals: App.Locals) {
  if (!locals.admin) {
    throw new ActionError({
      code: "UNAUTHORIZED",
      message: "Nicht angemeldet",
    });
  }
  return locals.admin;
}

type Context = Parameters<typeof ipHash>[0];

/** `true`, wenn die Anfrage das Rate-Limit (je IP) noch nicht erreicht hat */
const withinLimit = (name: RateLimitName, context: Context) =>
  takeRateLimit(name, ipHash(context));

/**
 * Wie `withinLimit`, aber je Nutzer (Cookie) und nur mit großzügiger
 * IP-Grenze: Im eduroam der Mensa teilen sich viele eine IP
 * (src/server/rate-limit.ts, `SHARED_IP_FACTOR`)
 */
const withinUserLimit = async (
  name: RateLimitName,
  context: Context,
  userId?: string | null
) =>
  takeUserRateLimit(name, {
    ip: ipHash(context),
    userId: userId === undefined ? await getUserId(context) : userId,
  });

const CURATE_ERRORS: Record<CurateError, string> = {
  "not-found": "Zuordnung nicht gefunden",
  "same-key": "Beide Texte haben schon denselben Schlüssel",
  "other-scope": "Nur Texte desselben Gerichts bzw. Sammelnamens",
  "own-key": "Der Text hat schon seinen eigenen Schlüssel",
};

/** Ergebnis von Trennen/Zusammenlegen: Cache leeren oder Fehler melden */
async function curated(
  cache: Parameters<typeof invalidateTags>[0],
  outcome: CurateResult | CurateError
) {
  if (typeof outcome === "string") {
    throw new ActionError({
      code: "BAD_REQUEST",
      message: CURATE_ERRORS[outcome],
    });
  }
  await invalidateTags(cache, tagsForSync(outcome), { settle: true });
  return outcome;
}

/** Formularwert "true"/"false" (z.coerce.boolean macht aus "false" true) */
const flag = z.enum(["true", "false"]).transform((value) => value === "true");

/**
 * Meldungen für Nutzer in der Sprache der Seite, von der die Action kommt
 * (Referer, src/middleware.ts); Admin-Actions bleiben deutsch
 */
const errorsOf = (context: { locals: App.Locals }) =>
  context.locals.i18n.t.errors;

const id = z.string().min(1).max(64);
const stars = z.number().int().min(1).max(5);

type RatingResult = { success: boolean; message: string; updatedAt?: Date };

/**
 * Astro Actions (POST /_actions/*, nie gecacht) für Feedback, Bewertungen
 * und den Admin-Bereich.
 */
export const server = {
  feedback: {
    submit: defineAction({
      input: z.object({
        message: z
          .string()
          .trim()
          .min(FEEDBACK_MESSAGE.min)
          .max(FEEDBACK_MESSAGE.max),
        email: z.email().max(255).optional(),
        type: z.enum(["contact", "feedback"]).default("feedback"),
      }),
      handler: async (input, context) => {
        const errors = errorsOf(context);
        if (
          !(
            withinLimit("feedback", context) &&
            takeRateLimit("feedbackTotal", "all")
          )
        ) {
          throw new ActionError({
            code: "TOO_MANY_REQUESTS",
            message: errors.rateLimit,
          });
        }
        try {
          await saveFeedback({ ...input, locale: context.locals.i18n.locale });
        } catch (error) {
          logError({
            message: "Error saving feedback",
            ctx: { error },
            source: "feedback",
          });
          throw new ActionError({
            code: "INTERNAL_SERVER_ERROR",
            message: errors.generic,
          });
        }
      },
    }),
  },
  rating: {
    /**
     * Eigene Bewertung zum Gerichtsschlüssel der gezeigten Ausgabe (für
     * Button-Beschriftung und Vorbelegung des Dialogs)
     */
    mine: defineAction({
      input: z.object({ dishKey: id }),
      handler: async ({ dishKey }, context) => {
        const userId = await getUserId(context);
        if (!(userId && (await withinUserLimit("read", context, userId)))) {
          return null;
        }
        return await getUserRating(userId, dishKey);
      },
    }),

    submit: defineAction({
      input: z.object({
        mealId: id,
        mensaMealId: id,
        value: stars,
        valuePrice: stars.optional(),
        valueQuantity: stars.optional(),
        valueTaste: stars.optional(),
        comment: z.string().max(500).optional(),
      }),
      handler: async (input, context): Promise<RatingResult> => {
        const errors = errorsOf(context);
        try {
          if (!hasConsent(context.cookies)) {
            return { success: false, message: errors.rating.noConsent };
          }
          if (!(await withinUserLimit("rating", context))) {
            return { success: false, message: errors.rateLimit };
          }
          // Die Ausgabe muss zum Gericht gehören; ihr Text und Schlüssel
          // kommen aus der DB, nie vom Client
          const [serving] = await db
            .select({
              mensaId: mensaMeal.mensaId,
              date: mensaMeal.date,
              name: mensaMeal.name,
              subtitle: mensaMeal.subtitle,
              dishKey: mensaMeal.dishKey,
            })
            .from(mensaMeal)
            .where(
              and(
                eq(mensaMeal.id, input.mensaMealId),
                eq(mensaMeal.mealId, input.mealId)
              )
            )
            .limit(1);
          if (!serving) {
            return { success: false, message: errors.rating.saveFailed };
          }
          const userId = await getOrCreateUser(context);
          // Neue oder geänderte Kommentare zusätzlich knapper (der Dialog
          // schickt den bisherigen Text bei jeder Änderung mit)
          const comment = input.comment?.trim();
          if (
            comment &&
            comment !==
              (await getUserRating(userId, serving.dishKey))?.comment &&
            !(await withinUserLimit("comment", context, userId))
          ) {
            return { success: false, message: errors.rateLimit };
          }
          const { result, ratingId, heldComment } = await upsertRating(
            userId,
            input,
            serving,
            context.locals.i18n.locale
          );
          // Wortfilter hat angeschlagen: zur Prüfung melden (sonst ist der
          // Kommentar schon öffentlich und steht nur im Admin als ungeprüft)
          if (heldComment) {
            notifyHeldComment({
              ratingId,
              mealId: input.mealId,
              stars: input.value,
              ...heldComment,
            });
          }
          await invalidateTags(context.cache, [TAG.ratings(serving.dishKey)], {
            settle: true,
          });
          return {
            success: true,
            message:
              result === "created"
                ? errors.rating.created
                : errors.rating.updated,
            updatedAt: new Date(),
          };
        } catch (error) {
          logError({
            message: "Error submitting rating",
            ctx: { mealId: input.mealId, error },
            source: "ratings",
            notify: false,
          });
          return { success: false, message: errors.rating.saveFailed };
        }
      },
    }),

    /** per Gerichtsschlüssel (Detailseite) oder Bewertungs-ID (Meine Daten) */
    delete: defineAction({
      input: z.union([z.object({ ratingId: id }), z.object({ dishKey: id })]),
      handler: async (input, context): Promise<RatingResult> => {
        const errors = errorsOf(context);
        try {
          if (!hasConsent(context.cookies)) {
            return { success: false, message: errors.rating.noConsent };
          }
          const userId = await getUserId(context);
          if (!(await withinUserLimit("rating", context, userId))) {
            return { success: false, message: errors.rateLimit };
          }
          if (!userId) {
            return { success: false, message: errors.rating.notFound };
          }
          const dishKey = await deleteUserRating(userId, input);
          if (!dishKey) {
            return { success: false, message: errors.rating.deleteFailed };
          }
          await invalidateTags(context.cache, [TAG.ratings(dishKey)], {
            settle: true,
          });
          return { success: true, message: errors.rating.deleted };
        } catch (error) {
          logError({
            message: "Error deleting rating",
            ctx: { input, error },
            source: "ratings",
            notify: false,
          });
          return { success: false, message: errors.rating.deleteFailed };
        }
      },
    }),
  },
  comments: {
    /**
     * Eigene Likes und eigener Kommentar zu einem Gerichtsschlüssel (Zustand
     * der Herzen)
     */
    mine: defineAction({
      input: z.object({ dishKey: id }),
      handler: async ({ dishKey }, context) => {
        const userId = await getUserId(context);
        return userId && (await withinUserLimit("read", context, userId))
          ? await getOwnCommentState(userId, dishKey)
          : { liked: [], own: null };
      },
    }),

    like: defineAction({
      input: z.object({ ratingId: id, liked: z.boolean() }),
      handler: async (
        { ratingId, liked },
        context
      ): Promise<{ success: boolean; message?: string; likes?: number }> => {
        const errors = errorsOf(context);
        if (!hasConsent(context.cookies)) {
          return { success: false, message: errors.comment.likeNoConsent };
        }
        if (!(await withinUserLimit("like", context))) {
          return { success: false, message: errors.rateLimit };
        }
        try {
          const userId = await getOrCreateUser(context);
          const result = await setCommentLike(userId, ratingId, liked);
          if (!result.ok) {
            return {
              success: false,
              message:
                result.reason === "own"
                  ? errors.comment.likeOwn
                  : errors.comment.notFound,
            };
          }
          await invalidateTags(context.cache, [TAG.comments(result.dishKey)], {
            settle: true,
          });
          return { success: true, likes: result.likes };
        } catch (error) {
          logError({
            message: "Error liking comment",
            ctx: { ratingId, error },
            source: "ratings",
            notify: false,
          });
          return { success: false, message: errors.failed };
        }
      },
    }),
  },
  reports: {
    /**
     * Kommentar melden (Art. 16 DSA, src/server/comment-report.ts): ohne
     * Cookie-Consent, der Kommentar ist danach sofort ausgeblendet
     */
    submit: defineAction({
      input: z.object({
        ratingId: id,
        reason: z.enum(REPORT_REASON_KEYS),
        note: z.string().trim().max(REPORT_NOTE_MAX).optional(),
      }),
      handler: async (
        input,
        context
      ): Promise<{ success: boolean; message?: string }> => {
        const errors = errorsOf(context);
        if (!withinLimit("report", context)) {
          return { success: false, message: errors.rateLimit };
        }
        try {
          const result = await reportComment(context.cache, {
            ...input,
            locale: context.locals.i18n.locale,
          });
          return result.ok
            ? { success: true }
            : { success: false, message: errors.comment.notFound };
        } catch (error) {
          logError({
            message: "Error reporting comment",
            ctx: { ratingId: input.ratingId, error },
            source: "ratings",
          });
          return { success: false, message: errors.failed };
        }
      },
    }),
  },
  favorites: {
    /**
     * Lieblingsgerichte (Gerichtsschlüssel) mit nächstem Termin (/favoriten).
     * Heißt `keys`, nicht mehr `ids`: Ältere Seiten im Cache, die noch
     * Gericht-IDs schicken, scheitern an der Prüfung, statt die Favoriten als
     * unbekannt zu verwerfen.
     */
    list: defineAction({
      input: z.object({ keys: z.array(id).max(MAX_FAVORITES) }),
      handler: async ({ keys }, context) => {
        if (!(await withinUserLimit("read", context))) {
          throw new ActionError({
            code: "TOO_MANY_REQUESTS",
            message: errorsOf(context).rateLimit,
          });
        }
        return await getFavoriteMeals(
          [...new Set(keys)],
          todayBerlin(),
          context.locals.i18n.locale
        );
      },
    }),
    /**
     * Favoriten von früher (Gericht-IDs) in Gerichtsschlüssel umrechnen
     * (lib/favorites-migrate.ts). Unbekannte IDs fehlen in der Antwort.
     */
    migrate: defineAction({
      input: z.object({ ids: z.array(id).max(MAX_FAVORITES) }),
      handler: async ({ ids }, context) => {
        if (!(await withinUserLimit("read", context))) {
          throw new ActionError({
            code: "TOO_MANY_REQUESTS",
            message: errorsOf(context).rateLimit,
          });
        }
        return Object.fromEntries(await legacyFavoriteKeys([...new Set(ids)]));
      },
    }),
  },
  push: {
    subscribe: defineAction({
      input: z.object({
        endpoint: z
          .url()
          .max(1000)
          .refine(isPushEndpoint, "Unbekannter Push-Dienst"),
        keys: z.object({
          p256dh: z.string().min(1).max(255),
          auth: z.string().min(1).max(255),
        }),
        favorites: z.array(id).max(MAX_FAVORITES),
        mensaIds: z.array(id).max(50),
        /** Sprache der Seite (Texte der Benachrichtigungen) */
        locale: z.string().max(8).optional(),
      }),
      handler: async ({ locale, ...input }, context) => {
        const errors = errorsOf(context);
        if (!withinLimit("push", context)) {
          return { success: false, message: errors.rateLimit };
        }
        try {
          await upsertSubscription({
            ...input,
            // ältere Seiten schicken keine: Sprache der Seite (Referer)
            locale: isLocale(locale) ? locale : context.locals.i18n.locale,
          });
          return { success: true };
        } catch (error) {
          logError({
            message: "Error saving push subscription",
            ctx: { error },
            source: "push",
            notify: false,
          });
          return { success: false, message: errors.failed };
        }
      },
    }),
    unsubscribe: defineAction({
      input: z.object({ endpoint: z.url().max(1000) }),
      handler: async ({ endpoint }, context) => {
        if (!withinLimit("push", context)) {
          return { success: false };
        }
        await deleteSubscription(endpoint);
        return { success: true };
      },
    }),
  },
  me: {
    /** Alles, was unter der Kennung dieses Browsers gespeichert ist (/meine-daten) */
    data: defineAction({
      handler: async (_input, context) => {
        const userId = await getUserId(context);
        if (!(await withinUserLimit("read", context, userId))) {
          throw new ActionError({
            code: "TOO_MANY_REQUESTS",
            message: errorsOf(context).rateLimit,
          });
        }
        return userId ? await getMyData(userId) : null;
      },
    }),

    /** Löscht Nutzer, Bewertungen, Kommentare und Likes (Art. 17 DSGVO) */
    delete: defineAction({
      handler: async (
        _input,
        context
      ): Promise<{ success: boolean; message?: string }> => {
        const errors = errorsOf(context);
        const userId = await getUserId(context);
        if (!(await withinUserLimit("rating", context, userId))) {
          return { success: false, message: errors.rateLimit };
        }
        if (!userId) {
          return { success: true };
        }
        try {
          const tags = await deleteMyData(userId);
          clearUserCookie(context);
          if (tags) {
            await invalidateTags(context.cache, tags, { settle: true });
          }
          return { success: true };
        } catch (error) {
          logError({
            message: "Error deleting user data",
            ctx: { error },
            source: "ratings",
            notify: false,
          });
          return { success: false, message: errors.failedLater };
        }
      },
    }),
  },
  admin: {
    setErrorResolved: defineAction({
      accept: "form",
      input: z.object({ id, resolved: flag }),
      handler: async ({ id: errorId, resolved }, context) => {
        requireAdmin(context.locals);
        return { updated: await setErrorResolved(errorId, resolved) };
      },
    }),
    setFeedbackDone: defineAction({
      accept: "form",
      input: z.object({ id, done: flag }),
      handler: async ({ id: feedbackId, done }, context) => {
        requireAdmin(context.locals);
        return { updated: await setFeedbackDone(feedbackId, done) };
      },
    }),
    setCommentStatus: defineAction({
      accept: "form",
      input: z.object({
        id,
        status: z.enum(["pending", "approved", "rejected"]),
      }),
      handler: async ({ id: ratingId, status }, context) => {
        requireAdmin(context.locals);
        return {
          updated: await moderateComment(context.cache, ratingId, status),
        };
      },
    }),
    /** Zwei Gerichtsschlüssel zusammenlegen (pipeline/dish/curate.ts) */
    mergeDishKeys: defineAction({
      accept: "form",
      input: z.object({ from: id, to: id }),
      handler: async ({ from, to }, context) => {
        requireAdmin(context.locals);
        return curated(context.cache, await mergeDishKeys(from, to));
      },
    }),
    /** Einem Text wieder seinen eigenen Schlüssel geben */
    splitDishText: defineAction({
      accept: "form",
      input: z.object({
        scope: z.string().min(1).max(64),
        text: z.string().max(255),
      }),
      handler: async ({ scope, text }, context) => {
        requireAdmin(context.locals);
        return curated(context.cache, await splitDishText(scope, text));
      },
    }),
    /**
     * Übersetzungen eines Texts löschen und sofort neu anstoßen
     * (/admin/meal/[id], src/server/translations/admin.ts)
     */
    retranslate: defineAction({
      accept: "form",
      input: z.object({
        kind: z.enum(["dish", "extra"]),
        name: z.string().min(1).max(255),
        subtitle: z.string().max(255).default(""),
      }),
      handler: async ({ kind, name, subtitle }, context) => {
        requireAdmin(context.locals);
        const result = await retranslate({
          kind,
          name,
          subtitle: kind === "extra" ? "" : subtitle,
        });
        await invalidateTags(context.cache, tagsForSync(result), {
          settle: true,
        });
        return result;
      },
    }),
    /** Probeaufruf an die KI (Übersicht, Karte „Umgebung“) */
    testAi: defineAction({
      accept: "form",
      handler: async (_input, context) => {
        requireAdmin(context.locals);
        if (!aiConfig) {
          throw new ActionError({
            code: "BAD_REQUEST",
            message: "KI nicht eingerichtet (AI_API_URL, AI_API_TOKEN)",
          });
        }
        return await testAi(aiConfig);
      },
    }),
    /** Push-Meldungen (Fehler, neue Kommentare) auf diesem Gerät */
    pushSubscribe: defineAction({
      input: z.object({
        endpoint: z
          .url()
          .max(1000)
          .refine(isPushEndpoint, "Unbekannter Push-Dienst"),
        keys: z.object({
          p256dh: z.string().min(1).max(255),
          auth: z.string().min(1).max(255),
        }),
      }),
      handler: async (input, context) => {
        const admin = requireAdmin(context.locals);
        await upsertAdminSubscription(input, admin.sub);
        return { success: true };
      },
    }),
    pushUnsubscribe: defineAction({
      input: z.object({ endpoint: z.url().max(1000) }),
      handler: async ({ endpoint }, context) => {
        requireAdmin(context.locals);
        await removeAdminSubscription(endpoint);
        return { success: true };
      },
    }),
  },
};
