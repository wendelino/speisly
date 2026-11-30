import type { APIRoute } from "astro";

// Web-App-Manifest je Sprache (/manifest.webmanifest, /en/manifest.webmanifest
// …): Die App startet in der Sprache, in der sie installiert wurde
// (Browser-Cache: server/index.mjs)
export const GET: APIRoute = ({ locals: { i18n } }) =>
  Response.json(
    {
      name: "Speisly",
      short_name: "Speisly",
      description: i18n.t.common.meta.manifestDescription,
      lang: i18n.tag,
      dir: i18n.dir,
      id: "/",
      start_url: i18n.href("/"),
      display: "standalone",
      background_color: "#901C4B",
      theme_color: "#000000",
      // Chrome verlangt ein Icon mit `any`, sonst gilt die Seite nicht als
      // installierbar (kein `beforeinstallprompt`, components/install)
      icons: (["any", "maskable"] as const).flatMap((purpose) =>
        [512, 256, 192].map((size) => ({
          src: `/icons/icon-${size}x${size}.png`,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose,
        }))
      ),
    },
    {
      headers: {
        "Content-Type": "application/manifest+json",
        // ändert sich praktisch nie (wie die Icons, server/index.mjs)
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    }
  );
