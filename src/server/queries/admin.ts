import {
  and,
  avg,
  count,
  desc,
  eq,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { apiResponse } from "@/lib/db/schema/api-response";
import type { mealChangeField } from "@/lib/db/schema/enums";
import { errorLog } from "@/lib/db/schema/error-log";
import { feedback } from "@/lib/db/schema/feedback";
import {
  commentReport,
  meal,
  mealChange,
  mealRating,
  mensa,
  mensaMeal,
  servingRemoval,
} from "@/lib/db/schema/schema";
import { syncRun } from "@/lib/db/schema/sync-run";
import type { ReportReason } from "@/lib/report-reasons";
import { db } from "../db";
import { commentHash } from "../moderation-token";
import type {
  Location,
  MeineMensaFoodPlanItem,
  MeineMensaResponse,
} from "../pipeline/types";
import { normalizeSrcId } from "../pipeline/utils";

/** Abfragen für den Admin-Bereich (src/pages/admin), nie gecacht */

export type MealChangeField = (typeof mealChangeField.enumValues)[number];
export type DoneFilter = "open" | "done" | "all";

const PAGE = 100;

/**
 * Noch nicht von einem Admin bestätigt: vom Wortfilter zurückgehaltene und
 * automatisch veröffentlichte Kommentare (src/server/ratings.ts)
 */
const unreviewedComment = and(
  isNotNull(mealRating.commentStatus),
  isNull(mealRating.commentModeratedAt)
);

export type OpenCounts = {
  openErrors: number;
  openFeedback: number;
  pendingComments: number;
};

/** Offene Fehler, offenes Feedback und ungeprüfte Kommentare (Übersicht und Navigation) */
export async function openCounts(): Promise<OpenCounts> {
  const [[errors], [openFeedback], [pendingComments]] = await Promise.all([
    db
      .select({ count: count() })
      .from(errorLog)
      .where(isNull(errorLog.resolvedAt)),
    db
      .select({ count: count() })
      .from(feedback)
      .where(eq(feedback.status, "open")),
    db.select({ count: count() }).from(mealRating).where(unreviewedComment),
  ]);
  return {
    openErrors: errors.count,
    openFeedback: openFeedback.count,
    pendingComments: pendingComments.count,
  };
}

export async function adminOverview() {
  const [counts, latest] = await Promise.all([
    openCounts(),
    // letzter Lauf je Scope
    db
      .selectDistinctOn([syncRun.scope])
      .from(syncRun)
      .orderBy(syncRun.scope, desc(syncRun.startedAt)),
  ]);
  return { ...counts, latestRuns: latest };
}

export function listSyncRuns(limit = PAGE) {
  return db
    .select()
    .from(syncRun)
    .orderBy(desc(syncRun.startedAt))
    .limit(limit);
}

/** Rohe API-Antworten eines Laufs, ohne Body (der kann mehrere MB groß sein) */
function runResponses(syncRunId: string) {
  return db
    .select({
      id: apiResponse.id,
      url: apiResponse.url,
      status: apiResponse.status,
      durationMs: apiResponse.durationMs,
      bytes: sql<number>`octet_length(${apiResponse.body})`,
      createdAt: apiResponse.createdAt,
    })
    .from(apiResponse)
    .where(eq(apiResponse.syncRunId, syncRunId))
    .orderBy(apiResponse.createdAt);
}

export async function getSyncRun(id: string) {
  const [run] = await db.select().from(syncRun).where(eq(syncRun.id, id));
  if (!run) {
    return null;
  }
  const [changes, removals, errors, responses] = await Promise.all([
    db
      .select({
        id: mealChange.id,
        mealId: mealChange.mealId,
        mealName: meal.name,
        field: mealChange.field,
        prev: mealChange.prev,
        next: mealChange.next,
      })
      .from(mealChange)
      .innerJoin(meal, eq(meal.id, mealChange.mealId))
      .where(eq(mealChange.syncRunId, id))
      .orderBy(meal.name),
    db
      .select({
        id: servingRemoval.id,
        mealId: servingRemoval.mealId,
        mealName: meal.name,
        mensaName: mensa.name,
        date: servingRemoval.date,
      })
      .from(servingRemoval)
      .innerJoin(meal, eq(meal.id, servingRemoval.mealId))
      .leftJoin(mensa, eq(mensa.id, servingRemoval.mensaId))
      .where(eq(servingRemoval.syncRunId, id))
      .orderBy(servingRemoval.date, meal.name),
    // Fehler, die zuletzt in diesem Lauf aufgetreten sind
    db
      .select()
      .from(errorLog)
      .where(eq(errorLog.lastSyncRunId, id))
      .orderBy(desc(errorLog.lastSeenAt)),
    runResponses(id),
  ]);
  return { run, changes, removals, errors, responses };
}

/** Eine rohe API-Antwort samt Body (src/pages/admin/api-response/[id].astro) */
export async function getApiResponse(id: string) {
  const [row] = await db
    .select()
    .from(apiResponse)
    .where(eq(apiResponse.id, id));
  return row ?? null;
}

/** Ein Eintrag aus `/food_plans` mit dem Namen der Mensa (`/locations`) */
export type OriginalItem = MeineMensaFoodPlanItem & { locationName?: string };

/**
 * Die Einträge eines Gerichts in den rohen API-Antworten eines Laufs
 * (Zuordnung wie im Sync über `normalizeSrcId`). `null`: keine Antwort
 * gespeichert, z. B. bei Läufen vor `api_response`.
 */
async function originalItems(
  syncRunId: string,
  srcId: string
): Promise<OriginalItem[] | null> {
  const rows = await db
    .select({ url: apiResponse.url, body: apiResponse.body })
    .from(apiResponse)
    .where(
      and(eq(apiResponse.syncRunId, syncRunId), eq(apiResponse.status, 200))
    );
  const plans = rows.filter((r) => r.url.includes("/food_plans?"));
  if (plans.length === 0) {
    return null;
  }
  const names = new Map<number, string>();
  for (const row of rows.filter((r) => r.url.endsWith("/locations"))) {
    for (const location of JSON.parse(row.body) as Location[]) {
      names.set(location.id, location.name);
    }
  }
  return plans
    .flatMap((row) => (JSON.parse(row.body) as MeineMensaResponse).data)
    .filter((item) => normalizeSrcId(item.food.id) === srcId)
    .map((item) => ({ ...item, locationName: names.get(item.location_id) }))
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.location_id - b.location_id
    );
}

/**
 * Eine Änderung oder entfernte Ausgabe (gleicher ID-Raum, `genId`) mit
 * Gericht, Sync-Lauf und den Originaldaten aus der API
 * (src/pages/admin/change/[id].astro)
 */
export async function getChangeDetail(id: string) {
  const [change] = await db
    .select({
      id: mealChange.id,
      field: mealChange.field,
      prev: mealChange.prev,
      next: mealChange.next,
      createdAt: mealChange.createdAt,
      syncRunId: mealChange.syncRunId,
      mealId: meal.id,
      mealName: meal.name,
      srcId: meal.srcId,
      mensaMealId: mealChange.mensaMealId,
      servingDate: mensaMeal.date,
      mensaName: mensa.name,
    })
    .from(mealChange)
    .innerJoin(meal, eq(meal.id, mealChange.mealId))
    .leftJoin(mensaMeal, eq(mensaMeal.id, mealChange.mensaMealId))
    .leftJoin(mensa, eq(mensa.id, mensaMeal.mensaId))
    .where(eq(mealChange.id, id));
  const [removal] = change
    ? []
    : await db
        .select({
          id: servingRemoval.id,
          date: servingRemoval.date,
          createdAt: servingRemoval.createdAt,
          syncRunId: servingRemoval.syncRunId,
          mealId: meal.id,
          mealName: meal.name,
          srcId: meal.srcId,
          mensaName: mensa.name,
        })
        .from(servingRemoval)
        .innerJoin(meal, eq(meal.id, servingRemoval.mealId))
        .leftJoin(mensa, eq(mensa.id, servingRemoval.mensaId))
        .where(eq(servingRemoval.id, id));
  const entry = change ?? removal;
  if (!entry) {
    return null;
  }
  const [[run], responses, original] = entry.syncRunId
    ? await Promise.all([
        db.select().from(syncRun).where(eq(syncRun.id, entry.syncRunId)),
        runResponses(entry.syncRunId),
        originalItems(entry.syncRunId, entry.srcId),
      ])
    : [[], [], null];
  return {
    change: change ?? null,
    removal: removal ?? null,
    run: run ? { ...run, responses } : null,
    original,
  };
}

/**
 * Ein Gericht mit allem, was der Admin-Bereich dazu weiß: Änderungsverlauf,
 * Ausgaben (vorhandene und vom Sync entfernte), Bewertungen und Fehler, deren
 * letzter Kontext das Gericht nennt (src/lib/admin-format.ts `mealIdOf`)
 */
export async function getAdminMeal(id: string) {
  const [row] = await db.select().from(meal).where(eq(meal.id, id));
  if (!row) {
    return null;
  }
  const [changes, servings, removals, [ratings], errors] = await Promise.all([
    db
      .select({
        id: mealChange.id,
        field: mealChange.field,
        prev: mealChange.prev,
        next: mealChange.next,
        syncRunId: mealChange.syncRunId,
        createdAt: mealChange.createdAt,
        // Zutaten/Extras: zu welcher Ausgabe
        mensaMealId: mealChange.mensaMealId,
        servingDate: mensaMeal.date,
        mensaName: mensa.name,
      })
      .from(mealChange)
      .leftJoin(mensaMeal, eq(mensaMeal.id, mealChange.mensaMealId))
      .leftJoin(mensa, eq(mensa.id, mensaMeal.mensaId))
      .where(eq(mealChange.mealId, id))
      .orderBy(desc(mealChange.createdAt)),
    db
      .select({
        id: mensaMeal.id,
        date: mensaMeal.date,
        mensaName: mensa.name,
      })
      .from(mensaMeal)
      .innerJoin(mensa, eq(mensa.id, mensaMeal.mensaId))
      .where(eq(mensaMeal.mealId, id))
      .orderBy(desc(mensaMeal.date))
      .limit(PAGE),
    db
      .select({
        id: servingRemoval.id,
        date: servingRemoval.date,
        mensaName: mensa.name,
        syncRunId: servingRemoval.syncRunId,
      })
      .from(servingRemoval)
      .leftJoin(mensa, eq(mensa.id, servingRemoval.mensaId))
      .where(eq(servingRemoval.mealId, id))
      .orderBy(desc(servingRemoval.date)),
    db
      .select({ count: count(), avg: avg(mealRating.value) })
      .from(mealRating)
      .where(eq(mealRating.mealId, id)),
    db
      .select()
      .from(errorLog)
      .where(
        or(
          sql`${errorLog.lastCtx}->>'mealId' = ${id}`,
          sql`${errorLog.lastCtx}->'change'->>'mealId' = ${id}`
        )
      )
      .orderBy(desc(errorLog.lastSeenAt)),
  ]);
  return {
    meal: row,
    changes,
    servings,
    removals,
    ratings: {
      count: ratings?.count ?? 0,
      avg: ratings?.avg ? Number(ratings.avg) : null,
    },
    errors,
  };
}

function doneCondition<T extends Parameters<typeof isNull>[0]>(
  column: T,
  filter: DoneFilter
) {
  if (filter === "open") {
    return isNull(column);
  }
  return filter === "done" ? isNotNull(column) : undefined;
}

export function listErrors(filter: DoneFilter = "open", limit = PAGE) {
  return db
    .select()
    .from(errorLog)
    .where(doneCondition(errorLog.resolvedAt, filter))
    .orderBy(desc(errorLog.lastSeenAt))
    .limit(limit);
}

export function listMealChanges(
  field: MealChangeField | null = null,
  limit = PAGE
) {
  return db
    .select({
      id: mealChange.id,
      mealId: mealChange.mealId,
      mealName: meal.name,
      field: mealChange.field,
      prev: mealChange.prev,
      next: mealChange.next,
      syncRunId: mealChange.syncRunId,
      createdAt: mealChange.createdAt,
    })
    .from(mealChange)
    .innerJoin(meal, eq(meal.id, mealChange.mealId))
    .where(field ? eq(mealChange.field, field) : undefined)
    .orderBy(desc(mealChange.createdAt))
    .limit(limit);
}

/** Entfernte Ausgaben, neueste zuerst (src/pages/admin/changes.astro) */
export function listServingRemovals(limit = PAGE) {
  return db
    .select({
      id: servingRemoval.id,
      mealId: servingRemoval.mealId,
      mealName: meal.name,
      mensaName: mensa.name,
      date: servingRemoval.date,
      syncRunId: servingRemoval.syncRunId,
      createdAt: servingRemoval.createdAt,
    })
    .from(servingRemoval)
    .innerJoin(meal, eq(meal.id, servingRemoval.mealId))
    .leftJoin(mensa, eq(mensa.id, servingRemoval.mensaId))
    .orderBy(desc(servingRemoval.createdAt))
    .limit(limit);
}

export function listFeedback(filter: DoneFilter = "open", limit = PAGE) {
  return db
    .select()
    .from(feedback)
    .where(filter === "all" ? undefined : eq(feedback.status, filter))
    .orderBy(desc(feedback.createdAt))
    .limit(limit);
}

export type CommentStatus = "pending" | "approved" | "rejected";
export type CommentFilter = CommentStatus | "all";

/**
 * Bewertungskommentare zur Moderation, älteste ungeprüfte zuerst.
 * `pending` = ungeprüft (zurückgehalten oder automatisch veröffentlicht).
 */
export function listComments(filter: CommentFilter = "pending", limit = PAGE) {
  return (
    db
      .select({
        id: mealRating.id,
        mealId: mealRating.mealId,
        mealName: meal.name,
        imgPath: meal.imgPath,
        mensaName: mensa.name,
        date: mealRating.servingDate,
        value: mealRating.value,
        comment: mealRating.comment,
        status: mealRating.commentStatus,
        locale: mealRating.commentLocale,
        moderatedAt: mealRating.commentModeratedAt,
        updatedAt: mealRating.updatedAt,
      })
      .from(mealRating)
      .innerJoin(meal, eq(meal.id, mealRating.mealId))
      // Mensa aus der Bewertung: auch Kommentare zu entfernten Ausgaben
      .leftJoin(mensa, eq(mensa.id, mealRating.mensaId))
      .where(
        filter === "all"
          ? isNotNull(mealRating.commentStatus)
          : filter === "pending"
            ? unreviewedComment
            : eq(mealRating.commentStatus, filter)
      )
      .orderBy(
        filter === "pending" ? mealRating.updatedAt : desc(mealRating.updatedAt)
      )
      .limit(limit)
  );
}

/**
 * Kommentar freigeben, ablehnen oder zurück in die Prüfung. Gibt den
 * Gerichtsschlüssel zurück (für die Cache-Invalidierung), `null` ohne
 * Treffer. `hash` (`commentHash`): Text, über den entschieden wurde; hat die
 * Person ihn inzwischen geändert, bleibt alles, wie es ist.
 */
export async function setCommentStatus(
  id: string,
  status: CommentStatus,
  hash?: string
) {
  return await db.transaction(async (tx) => {
    if (hash !== undefined) {
      const [current] = await tx
        .select({ comment: mealRating.comment })
        .from(mealRating)
        .where(eq(mealRating.id, id))
        .for("update");
      if (!current?.comment || commentHash(current.comment) !== hash) {
        return null;
      }
    }
    const rows = await tx
      .update(mealRating)
      .set({
        commentStatus: status,
        commentModeratedAt: status === "pending" ? null : sql`now()`,
        // updatedAt soll den Zeitpunkt der Bewertung behalten
        updatedAt: sql`${mealRating.updatedAt}`,
      })
      .where(and(eq(mealRating.id, id), isNotNull(mealRating.commentStatus)))
      .returning({ dishKey: mealRating.dishKey });
    // Freigeben oder Ablehnen ist die Entscheidung über alle offenen
    // Meldungen (src/server/comment-report.ts); „Zurückhalten“ nicht
    if (rows.length > 0 && status !== "pending") {
      await tx
        .update(commentReport)
        .set({ resolvedAt: sql`now()` })
        .where(
          and(eq(commentReport.ratingId, id), isNull(commentReport.resolvedAt))
        );
    }
    return rows[0]?.dishKey ?? null;
  });
}

/**
 * Kommentare mit offenen Meldungen, älteste Meldung zuerst (oben in
 * /admin/comments). Gründe und Begründungen aller offenen Meldungen.
 */
export function listReportedComments(limit = PAGE) {
  return (
    db
      .select({
        id: mealRating.id,
        mealId: mealRating.mealId,
        mealName: meal.name,
        imgPath: meal.imgPath,
        mensaName: mensa.name,
        value: mealRating.value,
        comment: mealRating.comment,
        status: mealRating.commentStatus,
        locale: mealRating.commentLocale,
        updatedAt: mealRating.updatedAt,
        reports: count(commentReport.id),
        reasons: sql<
          ReportReason[]
        >`array_agg(distinct ${commentReport.reason}::text)`,
        /** Begründungen mit der Sprache, in der gemeldet wurde */
        notes: sql<
          { note: string; locale: string | null }[]
        >`coalesce(json_agg(json_build_object('note', ${commentReport.note}, 'locale', ${commentReport.locale}) order by ${commentReport.createdAt}) filter (where ${commentReport.note} is not null), '[]')`,
        firstReportedAt: sql<Date>`min(${commentReport.createdAt})`.mapWith(
          (value: string | Date) => new Date(value)
        ),
      })
      .from(commentReport)
      .innerJoin(mealRating, eq(mealRating.id, commentReport.ratingId))
      .innerJoin(meal, eq(meal.id, mealRating.mealId))
      .leftJoin(mensa, eq(mensa.id, mealRating.mensaId))
      // Kommentar entfernt: nichts zu entscheiden. Die Meldung bleibt offen,
      // ein neuer Text wartet dann wieder auf Prüfung (src/server/ratings.ts)
      .where(
        and(isNull(commentReport.resolvedAt), isNotNull(mealRating.comment))
      )
      .groupBy(mealRating.id, meal.id, mensa.id)
      .orderBy(sql`min(${commentReport.createdAt})`)
      .limit(limit)
  );
}

/** Fehler erledigt bzw. wieder offen */
export async function setErrorResolved(id: string, resolved: boolean) {
  const rows = await db
    .update(errorLog)
    .set({ resolvedAt: resolved ? sql`now()` : null })
    .where(eq(errorLog.id, id))
    .returning({ id: errorLog.id });
  return rows.length > 0;
}

export async function setFeedbackDone(id: string, done: boolean) {
  const rows = await db
    .update(feedback)
    .set({
      status: done ? "done" : "open",
      handledAt: done ? sql`now()` : null,
    })
    .where(eq(feedback.id, id))
    .returning({ id: feedback.id });
  return rows.length > 0;
}

/**
 * Sucht eine ID in allen Tabellen des Admin-Bereichs (Suche im Header,
 * src/pages/admin/search.astro). Gerichte auch per `src_id`, Mensen per Slug,
 * Fehler auch, wenn ihr letzter Kontext die ID nennt (z. B. `servings` aus
 * dem Sync).
 */
export async function searchById(query: string) {
  const id = query.trim();
  const ratingCount = sql<number>`(select count(*)::int from ${mealRating} where ${mealRating.mensaMealId} = ${mensaMeal.id})`;
  const [
    meals,
    servings,
    removals,
    ratings,
    mensen,
    runs,
    changes,
    feedbacks,
    errors,
  ] = await Promise.all([
    db
      .select({
        id: meal.id,
        name: meal.name,
        srcId: meal.srcId,
        imgPath: meal.imgPath,
      })
      .from(meal)
      .where(or(eq(meal.id, id), eq(meal.srcId, id))),
    db
      .select({
        id: mensaMeal.id,
        date: mensaMeal.date,
        mealId: mensaMeal.mealId,
        mealName: meal.name,
        mensaName: mensa.name,
        ratings: ratingCount,
      })
      .from(mensaMeal)
      .innerJoin(meal, eq(meal.id, mensaMeal.mealId))
      .innerJoin(mensa, eq(mensa.id, mensaMeal.mensaId))
      .where(eq(mensaMeal.id, id)),
    db
      .select({
        id: servingRemoval.id,
        date: servingRemoval.date,
        mealId: servingRemoval.mealId,
        mealName: meal.name,
        mensaName: mensa.name,
        syncRunId: servingRemoval.syncRunId,
      })
      .from(servingRemoval)
      .innerJoin(meal, eq(meal.id, servingRemoval.mealId))
      .leftJoin(mensa, eq(mensa.id, servingRemoval.mensaId))
      .where(eq(servingRemoval.id, id)),
    db
      .select({
        id: mealRating.id,
        mealId: mealRating.mealId,
        mealName: meal.name,
        mensaMealId: mealRating.mensaMealId,
        value: mealRating.value,
        comment: mealRating.comment,
        createdAt: mealRating.createdAt,
      })
      .from(mealRating)
      .innerJoin(meal, eq(meal.id, mealRating.mealId))
      .where(eq(mealRating.id, id)),
    db
      .select({ id: mensa.id, name: mensa.name, slug: mensa.slug })
      .from(mensa)
      .where(or(eq(mensa.id, id), eq(mensa.slug, id))),
    db.select().from(syncRun).where(eq(syncRun.id, id)),
    db
      .select({
        id: mealChange.id,
        mealId: mealChange.mealId,
        mealName: meal.name,
        field: mealChange.field,
        createdAt: mealChange.createdAt,
      })
      .from(mealChange)
      .innerJoin(meal, eq(meal.id, mealChange.mealId))
      .where(eq(mealChange.id, id)),
    db.select().from(feedback).where(eq(feedback.id, id)),
    db
      .select()
      .from(errorLog)
      .where(
        or(
          eq(errorLog.id, id),
          eq(errorLog.fingerprint, id),
          // kurze Suchbegriffe träfen fast jeden Kontext
          id.length >= 8
            ? sql`position(${id} in ${errorLog.lastCtx}::text) > 0`
            : undefined
        )
      )
      .orderBy(desc(errorLog.lastSeenAt))
      .limit(PAGE),
  ]);
  return {
    meals,
    servings,
    removals,
    ratings,
    mensen,
    runs,
    changes,
    feedbacks,
    errors,
  };
}
