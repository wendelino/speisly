/**
 * Lieblingsgerichte im localStorage des Browsers, als Gerichtsschlüssel
 * (src/server/pipeline/dish/key.ts, wie die Bewertungen). Funktional notwendig für die
 * gewünschte Funktion, daher ohne Cookie-Consent; der Server kennt sie nur
 * bei aktivierten Benachrichtigungen (lib/push-client.ts).
 *
 * Früher standen hier Gericht-IDs unter `speisly-favorites`. Die rechnet
 * lib/favorites-migrate.ts einmalig um; bis dahin zeigt `favoritesBoot` sie
 * weiter an der Gericht-ID an.
 *
 * Auf den Speiseplänen markiert `favoritesBoot` (inline im <head>) die Karten
 * per generiertem CSS, wie die Filter (lib/filters/boot.ts).
 */
const FAVORITES_KEY = "speisly-favorite-dishes";
/** Gericht-IDs von vor der Umstellung auf Gerichtsschlüssel */
export const LEGACY_FAVORITES_KEY = "speisly-favorites";
export const MAX_FAVORITES = 100;
export const FAVORITES_EVENT = "speisly:favorites-changed";
const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

function readList(storageKey: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(value)
      ? value.filter(
          (id): id is string => typeof id === "string" && SAFE_ID.test(id)
        )
      : [];
  } catch {
    return [];
  }
}

/** Gerichtsschlüssel der Favoriten, neueste zuerst */
export function readFavorites(): string[] {
  return readList(FAVORITES_KEY);
}

/** Noch nicht umgerechnete Gericht-IDs (lib/favorites-migrate.ts) */
export function readLegacyFavorites(): string[] {
  return readList(LEGACY_FAVORITES_KEY);
}

export function writeFavorites(keys: string[]): void {
  try {
    localStorage.setItem(
      FAVORITES_KEY,
      JSON.stringify([...new Set(keys)].slice(0, MAX_FAVORITES))
    );
  } catch {
    // Speicher voll oder gesperrt (privater Modus): Favorit gilt nur bis zum Neuladen
  }
  document.dispatchEvent(new CustomEvent(FAVORITES_EVENT, { detail: keys }));
}

/** Entfernt die alten Gericht-IDs (nach dem Umrechnen) */
export function clearLegacyFavorites(): void {
  try {
    localStorage.removeItem(LEGACY_FAVORITES_KEY);
  } catch {
    // gesperrter Speicher: nichts zu löschen
  }
}

export function isFavorite(id: string): boolean {
  return readFavorites().includes(id);
}

/** Setzt oder entfernt einen Favoriten, gibt den neuen Zustand zurück */
export function setFavorite(id: string, favorite: boolean): boolean {
  const current = readFavorites().filter((entry) => entry !== id);
  // neueste zuerst; älteste fallen über dem Limit heraus
  writeFavorites(favorite ? [id, ...current].slice(0, MAX_FAVORITES) : current);
  return favorite;
}

/** Entfernt alle Favoriten (Meine Daten → „Alle meine Daten löschen“) */
export function clearFavorites(): void {
  try {
    localStorage.removeItem(FAVORITES_KEY);
  } catch {
    // gesperrter Speicher: nichts zu löschen
  }
  clearLegacyFavorites();
  document.dispatchEvent(new CustomEvent(FAVORITES_EVENT, { detail: [] }));
}

/**
 * Inline im <head> der Speisepläne (layouts/plan-layout.astro): zeigt das
 * Herz an Karten von Favoriten (meal-card.astro `data-dish-key`, `.m-fav`;
 * noch nicht umgerechnete Gericht-IDs an `data-meal-id`).
 * Muss in sich geschlossen sein (wird per `toString()` eingebettet).
 */
export function favoritesBoot() {
  // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
  const SAFE = /^[A-Za-z0-9_-]{1,64}$/;
  const read = (key: string): string[] => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(value)
        ? value.filter(
            (id): id is string => typeof id === "string" && SAFE.test(id)
          )
        : [];
    } catch {
      // kein Speicher: keine Favoriten
      return [];
    }
  };
  const apply = () => {
    const selectors = [
      ...read("speisly-favorite-dishes").map(
        (key) => `[data-dish-key="${key}"]`
      ),
      ...read("speisly-favorites").map((id) => `[data-meal-id="${id}"]`),
    ];
    document.getElementById("speisly-favorites")?.remove();
    if (selectors.length === 0) {
      return;
    }
    const sel = selectors.join(",");
    const style = document.createElement("style");
    style.id = "speisly-favorites";
    style.textContent = `.m-card:is(${sel}) .m-fav{display:grid}.m-card:is(${sel}):not(:focus-visible){--tw-ring-color:color-mix(in oklab,var(--color-rose) 45%,transparent)}`;
    document.head.append(style);
  };
  apply();
  // Zurück aus dem bfcache: auf der Detailseite kann ein Favorit dazugekommen
  // oder weggefallen sein
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      apply();
    }
  });
}
