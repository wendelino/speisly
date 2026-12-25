import { writeCookie } from "./cookies";

/**
 * Welche Preise jemand zahlt: Studierende, Mitarbeitende oder Gäste
 * (Einstellung unter /meine-daten). Die Seiten sind für alle gleich
 * (gecacht) und enthalten alle drei Preise; `priceGroupBoot` setzt vor dem
 * ersten Paint `html[data-price]` (nur bei `work`/`guest`), CSS zeigt dann
 * den passenden Preis (`[data-pg]`, `[data-pg-tile]`, styles/components.css)
 * und sortiert danach (meal.css).
 */
export type PriceGroup = "stud" | "work" | "guest";

export const PRICE_GROUPS: readonly PriceGroup[] = ["stud", "work", "guest"];

export const PRICE_GROUP_COOKIE = "speisly_price_group";

/**
 * Inline-Script im <head> (layouts/base-layout.astro), in sich geschlossen
 * (per toString eingebettet); bekommt den Cookie-Namen als Argument
 */
export function priceGroupBoot(cookie: string) {
  const apply = () => {
    const parts = `; ${document.cookie}`.split(`; ${cookie}=`);
    const value = parts.length === 2 ? parts.pop()?.split(";")[0] : null;
    if (value === "work" || value === "guest") {
      document.documentElement.dataset.price = value;
    } else {
      delete document.documentElement.dataset.price;
    }
  };
  apply();
  // Zurück aus dem bfcache: inzwischen kann eine andere gewählt sein
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      apply();
    }
  });
}

function isPriceGroup(value: unknown): value is PriceGroup {
  return (PRICE_GROUPS as unknown[]).includes(value);
}

/** Gewählte Preisgruppe (im Browser, wie vom Boot-Script gesetzt) */
export function readPriceGroup(): PriceGroup {
  const value = document.documentElement.dataset.price;
  return isPriceGroup(value) ? value : "stud";
}

export function setPriceGroup(group: PriceGroup) {
  writeCookie(PRICE_GROUP_COOKIE, group);
  if (group === "stud") {
    delete document.documentElement.dataset.price;
  } else {
    document.documentElement.dataset.price = group;
  }
}
