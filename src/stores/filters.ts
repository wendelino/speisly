import { atom } from "nanostores";
import { writeCookie } from "@/lib/cookies";
import { type ExclusionCode, normalizeExclusionCodes } from "@/lib/exclusions";

/** Sortierung der Gerichte je Mensa (CSS `order`, meal.css) */
export type SortMode = "default" | "price-asc" | "price-desc" | "rating";
export const SORT_MODES: readonly SortMode[] = [
  "default",
  "price-asc",
  "price-desc",
  "rating",
];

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

type FilterRuntime = {
  initial: FilterState;
  apply: (state: FilterState) => void;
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
  return typeof window === "undefined"
    ? undefined
    : (window as Window & { speislyFilters?: FilterRuntime }).speislyFilters;
}

/**
 * Gemeinsamer Filterzustand für alle Islands und Scripts einer Seite.
 * Ersetzt den React-Context (Islands sind getrennte React-Roots).
 */
export const $filters = atom<FilterState>(runtime()?.initial ?? EMPTY_FILTERS);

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
export const setExcluded = (excluded: ExclusionCode[]) =>
  update({ excluded: normalizeExclusionCodes(excluded) });
export const setSort = (sort: SortMode) => update({ sort });
