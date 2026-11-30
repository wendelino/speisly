/**
 * Stellt `astro:env/server` für Scripts außerhalb von Astro bereit: Werte
 * aus der Umgebung, sonst die Defaults aus env-schema.mjs. Muss laufen,
 * bevor Server-Module geladen werden, die Scripts importieren diese
 * deshalb dynamisch (`await import(…)`) nach diesem Modul.
 */
import { plugin } from "bun";
import { envSchema } from "../../env-schema.mjs";

plugin({
  name: "astro-env-for-scripts",
  setup(build) {
    build.module("astro:env/server", () => ({
      loader: "object",
      exports: Object.fromEntries(
        Object.entries(envSchema).map(([name, field]) => [
          name,
          process.env[name] || ("default" in field ? field.default : undefined),
        ])
      ),
    }));
  },
});
