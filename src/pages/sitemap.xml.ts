import { SITE_URL } from "astro:env/server";
import type { APIRoute } from "astro";
import { todayBerlin } from "@/lib/dates";
import { TAG } from "@/server/cache-tags";
import { logError } from "@/server/log";
import { buildSitemap, SITEMAP_PAGES, sitemapMealIds } from "@/server/sitemap";

/**
 * Sitemap (src/server/sitemap.ts), genannt in robots.txt. Neue Gerichte
 * kommen mit dem Sync dazu: Der invalidiert `meals`, spätestens nach einem
 * Tag wird ohnehin neu erzeugt.
 */
export const prerender = false;

export const GET: APIRoute = async ({ cache }) => {
  let mealIds: string[];
  try {
    mealIds = await sitemapMealIds(todayBerlin());
  } catch (error) {
    logError({
      message: "Error building sitemap",
      ctx: { error },
      source: "queries",
    });
    return new Response(null, {
      status: 503,
      headers: { "Retry-After": "300" },
    });
  }
  cache.set({ maxAge: 24 * 3600, tags: [TAG.meals] });
  const paths = [
    ...SITEMAP_PAGES,
    ...mealIds.map((id) => `/meal/${encodeURIComponent(id)}`),
  ];
  return new Response(buildSitemap(SITE_URL, paths), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
