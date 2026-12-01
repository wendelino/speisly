import { PREVIEW, SITE_URL } from "astro:env/server";
import type { APIRoute } from "astro";
import { staticPolicy } from "@/server/cache-policy";
import { buildRobots } from "@/server/sitemap";

// Zur Laufzeit statt in public/: Die Sitemap-URL hängt an SITE_URL, und eine
// Testumgebung (PREVIEW) nennt keine Sitemap
export const prerender = false;

export const GET: APIRoute = ({ cache }) => {
  cache.set(staticPolicy());
  return new Response(buildRobots(SITE_URL, PREVIEW), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
