import { timingSafeEqual } from "node:crypto";
import type { APIContext } from "astro";
import { addDays, todayBerlin } from "@/lib/dates";
import { invalidateTags } from "./cache";
import { tagsForSync } from "./cache-policy";
import { TAG } from "./cache-tags";
import { logError } from "./log";
import type { SyncResult, SyncStats } from "./pipeline";
import type { DateRange } from "./pipeline/types";
import {
  collectRunErrors,
  currentSyncRun,
  runWithSyncRun,
} from "./sync-run-context";
import {
  EMPTY_COUNTS,
  type SyncCounts,
  type SyncScope,
  type SyncStatus,
} from "./sync-runs";
import type { RunSummary } from "./sync-summary";

const SYNC_SCOPES = [
  "today",
  "week",
  "midnight",
  "warm",
] as const satisfies readonly SyncScope[];

type Deps = {
  token: string | undefined;
  handleSync: (
    range: DateRange,
    options?: {
      allowMassRemoval?: boolean;
      onApplied?: (result: SyncResult) => Promise<void>;
    }
  ) => Promise<SyncResult & { stats: SyncStats }>;
  /** Bildvarianten für den Zeitraum erzeugen (src/server/images) */
  syncImages: (
    range: DateRange
  ) => Promise<SyncResult & { created: number; failed: number }>;
  prewarm: (baseUrl: string) => Promise<unknown>;
  /** Protokoll der Läufe (src/server/sync-runs.ts) */
  runs: {
    start: (scope: SyncScope, range: DateRange | null) => Promise<string>;
    finish: (
      id: string,
      result: { status: SyncStatus; counts: SyncCounts; error?: string | null }
    ) => Promise<{ durationMs: number }>;
  };
  /** Telegram-Meldung bei Fehlern (src/server/sync-summary.ts) */
  report: (summary: RunSummary) => Promise<void>;
};

function mergeResults(a: SyncResult, b: SyncResult): SyncResult {
  return {
    changedDates: [...new Set([...a.changedDates, ...b.changedDates])].sort(),
    changedMealIds: [
      ...new Set([...a.changedMealIds, ...b.changedMealIds]),
    ].sort(),
    changedDishKeys: [
      ...new Set([...(a.changedDishKeys ?? []), ...(b.changedDishKeys ?? [])]),
    ].sort(),
  };
}

/** Bearer-Token prüfen (zeitkonstant); auch für /api/notify */
export function authorized(
  request: Request,
  expectedToken: string | undefined
): boolean {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expected = Buffer.from(expectedToken ?? "");
  const actual = Buffer.from(token);
  // ohne Token (astro dev) passt nie etwas
  return (
    expected.length > 0 &&
    actual.length === expected.length &&
    timingSafeEqual(actual, expected)
  );
}

/** Seiten lokal vorwärmen (nicht über die öffentliche URL) */
function localBaseUrl(url: URL): string {
  const port = process.env.PORT || url.port || "4321";
  return `http://127.0.0.1:${port}`;
}

/** Meldung samt Ursache (Drizzle nennt nur die Query, Postgres den Grund) */
function errorText(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }
  return error.cause instanceof Error
    ? `${error.cause.message} | ${error.message}`
    : error.message;
}

type RunOutcome = {
  status: SyncStatus;
  counts: SyncCounts;
  error: string | null;
  result: SyncResult;
  images: { created: number; failed: number };
  tags: string[];
};

/**
 * Sync, Bilder und Invalidierung eines Laufs. Läuft im Kontext des Laufs
 * (sync-run-context.ts): Fehler hängen am Lauf und landen gesammelt in der
 * Zusammenfassung.
 */
async function execute(
  deps: Deps,
  {
    scope,
    range,
    force,
    cache,
  }: {
    scope: SyncScope;
    range: DateRange | null;
    force: boolean;
    cache: APIContext["cache"];
  }
): Promise<RunOutcome> {
  const outcome: RunOutcome = {
    status: "success",
    counts: { ...EMPTY_COUNTS },
    error: null,
    result: { changedDates: [], changedMealIds: [] },
    images: { created: 0, failed: 0 },
    tags: [],
  };
  if (range) {
    try {
      const { stats, ...result } = await deps.handleSync(range, {
        allowMassRemoval: force,
        // neuer Plan sofort sichtbar; nach Übersetzungen und Bildern unten
        // noch einmal
        onApplied: (applied) => invalidateTags(cache, tagsForSync(applied)),
      });
      outcome.result = result;
      outcome.counts = { ...outcome.counts, ...stats };
      if (stats.massRemoval) {
        outcome.status = "partial";
      }
    } catch (error) {
      logError({
        message: "Error syncing data",
        ctx: { scope, error },
        source: "sync",
      });
      return {
        ...outcome,
        status: "failed",
        error: errorText(error),
      };
    }

    // Bilder nach dem Sync und vor der Invalidierung: Seiten, die danach neu
    // rendern, verweisen schon auf die Varianten. Fehler hier brechen den
    // Sync nicht ab, die Seiten zeigen dann das Original.
    try {
      const { created, failed, ...changed } = await deps.syncImages(range);
      outcome.images = { created, failed };
      outcome.counts.imagesCreated = created;
      outcome.counts.imagesFailed = failed;
      outcome.result = mergeResults(outcome.result, changed);
    } catch (error) {
      outcome.status = "partial";
      logError({
        message: "Error syncing images",
        ctx: { scope, error },
        source: "sync",
      });
    }
  }

  // Startseite: läuft um Mitternacht ohnehin ab (maxAge); der Tag ist ein
  // Sicherheitsnetz, falls die Uhr des Prozesses abweicht
  outcome.tags = [
    ...tagsForSync(outcome.result),
    ...(scope === "midnight" ? [TAG.home] : []),
  ];
  await invalidateTags(cache, outcome.tags);
  return outcome;
}

/**
 * Handler für POST /api/sync (src/pages/api/sync.ts). Abhängigkeiten werden
 * übergeben, damit der Ablauf ohne echten Sync testbar ist.
 */
export function createSyncHandler(deps: Deps) {
  // Daten-Syncs nacheinander: Zwei gleichzeitige (Start-Sync nach einem
  // Deploy und Cron) planten sonst vom selben alten Stand aus
  let queue: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(run: () => Promise<T>): Promise<T> => {
    const result = queue.then(run);
    queue = result.catch(() => null);
    return result;
  };

  return async ({
    request,
    url,
    cache,
  }: Pick<APIContext, "request" | "url" | "cache">): Promise<Response> => {
    if (!authorized(request, deps.token)) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
    const scope = (url.searchParams.get("scope") ?? "week") as SyncScope;
    if (!SYNC_SCOPES.includes(scope)) {
      return Response.json(
        { error: `Unknown scope, expected one of ${SYNC_SCOPES.join(", ")}` },
        { status: 400 }
      );
    }

    const today = todayBerlin();
    const range =
      scope === "today"
        ? { from: today, to: today }
        : scope === "week"
          ? { from: today, to: addDays(today, 7) }
          : null;

    const runId = await deps.runs.start(scope, range);
    const { outcome, errors } = await runWithSyncRun(runId, async () => {
      const run = () =>
        execute(deps, {
          scope,
          range,
          force: url.searchParams.get("force") === "1",
          cache,
        });
      const result = await (range ? inTurn(run) : run());
      const current = currentSyncRun();
      return {
        outcome: result,
        errors: current ? await collectRunErrors(current) : [],
      };
    });
    const { durationMs } = await deps.runs.finish(runId, {
      status: outcome.status,
      counts: outcome.counts,
      error: outcome.error,
    });
    deps
      .report({
        scope,
        status: outcome.status,
        durationMs,
        counts: outcome.counts,
        errors,
      })
      .catch((error: unknown) =>
        logError({
          message: "Sync summary failed",
          ctx: { runId, error },
          source: "sync",
          notify: false,
        })
      );

    if (outcome.status === "failed") {
      return Response.json(
        { error: "Error syncing data", runId },
        { status: 500 }
      );
    }

    // im Hintergrund – die Antwort soll nicht auf das Rendern warten
    deps.prewarm(localBaseUrl(url)).catch((error: unknown) =>
      logError({
        message: "Prewarm failed",
        ctx: { error },
        source: "sync",
        notify: false,
      })
    );

    return Response.json({
      scope,
      runId,
      status: outcome.status,
      ...outcome.result,
      images: outcome.images,
      invalidatedTags: outcome.tags,
    });
  };
}
