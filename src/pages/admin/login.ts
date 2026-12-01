import type { APIRoute } from "astro";
import { adminAuth, adminCookie, adminUrl } from "@/server/admin";
import { FLOW_COOKIE, FLOW_TTL_SECONDS } from "@/server/admin-auth";
import { logError } from "@/server/log";

/** Startet den Login beim OIDC-Provider (src/server/admin-auth.ts) */
export const prerender = false;

export const GET: APIRoute = async (context) => {
  if (!adminAuth) {
    return new Response("Admin-Bereich ist nicht konfiguriert", {
      status: 503,
    });
  }
  try {
    const { url, flowCookie } = await adminAuth.startLogin({
      redirectUri: adminUrl("/admin/callback"),
      next: context.url.searchParams.get("next"),
    });
    context.cookies.set(FLOW_COOKIE, flowCookie, adminCookie(FLOW_TTL_SECONDS));
    return context.redirect(url, 302);
  } catch (error) {
    logError({
      message: "Admin login start failed",
      ctx: { error },
      source: "admin",
    });
    return new Response("Anmeldedienst nicht erreichbar", { status: 502 });
  }
};
