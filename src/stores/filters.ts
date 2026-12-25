import { atom } from "nanostores";
import { writeCookie } from "@/lib/cookies";
import { type ExclusionCode, normalizeExclusionCodes } from "@/lib/exclusions";

/** Ernährungsform im Filter-Dialog: alles, vegetarisch oder vegan */
export type Diet = "all" | "veggie" | "vegan";

/** Sortierung der Gerichte je Mensa (CSS `order`, meal.css) */
export type SortMode = "default" | "price-asc" | "price-desc" | "rating";

export type FilterState = {
  selectedMensen: string[];
  showVeggie: boolean;
  showVegan: boolean;
  /**
   * Ausgeschlossene Zutaten (lib/exclusions.ts): Allergen-Gruppen und
   * Kennzeichnungen wie 45 Schwein; Gerichte damit sind ausgeblendet
   */
  excluded: ExclusionCode[];
  sort: SortMode;
};

/** `window.speislyFilters` (lib/filters/boot.ts, Typ in lib/types.d.ts) */
export type FilterRuntime = {
  initial: FilterState;
  /** aktueller Stand der Cookies */
  read: () => FilterState;
  apply: (state: FilterState) => void;
  /** Hinweise „N Gerichte ausgeblendet“ neu zählen */
  refresh: () => void;
  cookies: {
    mensen: string;
    veggie: string;
    vegan: string;
    excluded: string;
    sort: string;
  };
};

const EMPTY_FILTERS: FilterState = {
  selectedMensen: [],
  showVeggie: false,
  showVegan: false,
  excluded: [],
  sort: "default",
};

/** Vom Inline-Script in layouts/plan-layout.astro bereitgestellt (nur im Browser) */
function runtime(): FilterRuntime | undefined {
  return typeof window === "undefined" ? undefined : window.speislyFilters;
}

/**
 * Gemeinsamer Filterzustand für alle Islands und Scripts einer Seite.
 * Ersetzt den React-Context (Islands sind getrennte React-Roots).
 */
export const $filters = atom<FilterState>(runtime()?.initial ?? EMPTY_FILTERS);

// Zurück aus dem bfcache: sonst schriebe die nächste Änderung den alten Stand
// zurück in die Cookies (z. B. ohne ein inzwischen ausgeschlossenes Allergen)
if (typeof window !== "undefined") {
  window.addEventListener("pageshow", (event) => {
    const rt = runtime();
    if (event.persisted && rt) {
      $filters.set(rt.read());
    }
  });
}

function update(patch: Partial<FilterState>) {
  const previous = $filters.get();
  const next = { ...previous, ...patch };
  $filters.set(next);
  const rt = runtime();
  if (!rt) {
    return;
  }
  writeCookie(rt.cookies.mensen, JSON.stringify(next.selectedMensen));
  writeCookie(rt.cookies.veggie, next.showVeggie ? "true" : "false");
  writeCookie(rt.cookies.vegan, next.showVegan ? "true" : "false");
  writeCookie(rt.cookies.excluded, JSON.stringify(next.excluded));
  writeCookie(rt.cookies.sort, next.sort);
  rt.apply(next);
  // Push-Abo kennt die Mensa-Auswahl (Benachrichtigung nur für diese)
  if (
    patch.selectedMensen &&
    patch.selectedMensen.join() !== previous.selectedMensen.join()
  ) {
    import("@/lib/push-client").then(({ syncPush }) => syncPush());
  }
}

export const setSelectedMensen = (selectedMensen: string[]) =>
  update({ selectedMensen });
export const setShowVeggie = (showVeggie: boolean) => update({ showVeggie });
export const setShowVegan = (showVegan: boolean) => update({ showVegan });
/** Beide Schalter in einem Schritt (ein Update, keine Zwischenstufe) */
export const setDiet = (diet: Diet) =>
  update({ showVeggie: diet === "veggie", showVegan: diet === "vegan" });
export const setExcluded = (excluded: ExclusionCode[]) =>
  update({ excluded: normalizeExclusionCodes(excluded) });
export const setSort = (sort: SortMode) => update({ sort });
