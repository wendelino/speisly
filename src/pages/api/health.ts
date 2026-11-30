import type { APIRoute } from "astro";
import { version } from "../../../package.json";

// On-demand gerendert: Healthcheck für Deploy/Monitoring (keine DB-Abfrage).
// `version` prüft der Deploy (scripts/ci/dokploy-deploy.sh): Erst wenn die
// Seite die neue Version meldet, gilt ein Release als ausgerollt.
export const prerender = false;

export const GET: APIRoute = () =>
  Response.json(
    { ok: true, version, runtime: process.versions.bun ? "bun" : "node" },
    { headers: { "Cache-Control": "no-store" } }
  );
