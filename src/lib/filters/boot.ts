import type { I18n } from "@/i18n";
import { LOCALE_INFO } from "@/i18n/locales";
import type { FilterState } from "@/stores/filters";

type PluralForms = {
  other: string;
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
};

/** Texte für `filterBoot` (als JSON eingebettet) */
export type FilterBootTexts = {
  /** Locale für `Intl` (LOCALE_INFO) */
  intl: string;
  mensen: PluralForms;
  excluded: PluralForms;
  hidden: PluralForms;
  shown: PluralForms;
  show: string;
  hideAgain: string;
};

/**
 * Filter (Mensen, vegetarisch/vegan) werden rein per CSS angewendet: Die Seite
 * ist für alle gleich (gecacht), der Filterzustand lebt in Cookies.
 *
 * `filterBoot` wird als Inline-Script im <head> ausgeführt (siehe
 * layouts/plan-layout.astro), also vor dem ersten Paint – kein Flackern. Es
 * setzt `data-diet`, `data-filter-veggie/-vegan`, `data-filter-excluded`,
 * `data-filter-active` und `data-sort` (Sortierung, styles/meal.css) auf <html> und erzeugt CSS für die Mensa-Auswahl
 * (Gruppen und Sprungmarken), die ausgeschlossenen Zutaten (Karten mit
 * `data-exclusions`, meal-card.astro) und die Chips „N Mensen“ / „Ohne N
 * Zutaten“ (statische
 * Regeln: styles/components.css). `hints` füllt je Mensa den Hinweis
 * „X Gerichte ausgeblendet“ (meal/hidden-meals-note.astro) und blendet
 * Bereiche ohne sichtbares Gericht aus; weil das Script im <head> läuft, ruft
 * meal-list.astro dafür nach der Liste `speislyFilters.refresh()` auf. Außerdem
 * stellt es `window.speislyFilters` bereit, über das der Store
 * (stores/filters.ts) Änderungen anwendet. Die Funktion muss in sich geschlossen sein, weil sie
 * per `toString()` inline eingebettet wird.
 *
 * `totalMensen`: Zahl der angezeigten Mensen; sind alle ausgewählt, gibt es
 * keinen Chip „N Mensen“. `texts`: Texte in der Sprache der Seite
 * (`filterBootTexts`), weil das Script vor den Browser-Texten läuft
 * (i18n/client.ts). `exclusionCodes`: gültige Codes für „Zutaten
 * ausschließen“ (EXCLUSION_CODES aus lib/exclusions.ts).
 */
export function filterBoot(
  totalMensen: number,
  texts: FilterBootTexts,
  exclusionCodes: readonly string[]
) {
  const COOKIES = {
    mensen: "speisly_mensa_preferences",
    veggie: "speisly_veggie_filter",
    vegan: "speisly_vegan_filter",
    // Name aus der Zeit, als es nur Allergene gab: Auswahl bleibt erhalten
    excluded: "speisly_allergen_filter",
    sort: "speisly_sort",
  };
  const SORTS = ["default", "price-asc", "price-desc", "rating"];
  // biome-ignore lint/performance/useTopLevelRegex: Funktion muss in sich geschlossen sein (toString)
  const SAFE_ID = /^[A-Za-z0-9_-]+$/;
  const excludable = (code: string) => exclusionCodes.includes(code);

  const readCookie = (key: string): string | null => {
    const parts = `; ${document.cookie}`.split(`; ${key}=`);
    return parts.length === 2 ? (parts.pop()?.split(";")[0] ?? null) : null;
  };

  const parseList = (raw: string | null): string[] => {
    if (!raw) {
      return [];
    }
    for (const candidate of [raw, decodeURIComponent(raw)]) {
      try {
        const value: unknown = JSON.parse(candidate);
        if (Array.isArray(value)) {
          return value.filter((v): v is string => typeof v === "string");
        }
      } catch {
        // nächste Variante probieren
      }
    }
    return [];
  };

  const read = () => ({
    selectedMensen: parseList(readCookie(COOKIES.mensen)),
    showVeggie: readCookie(COOKIES.veggie) === "true",
    showVegan: readCookie(COOKIES.vegan) === "true",
    excluded: parseList(readCookie(COOKIES.excluded)).filter((code) =>
      excludable(code)
    ),
    sort: SORTS.includes(readCookie(COOKIES.sort) ?? "")
      ? (readCookie(COOKIES.sort) as string)
      : "default",
  });

  const state = read();
  let current = state;

  // Mehrzahl wie `count` in i18n/format.ts (hier in sich geschlossen)
  const rules = new Intl.PluralRules(texts.intl);
  const numbers = new Intl.NumberFormat(texts.intl);
  const count = (forms: PluralForms, n: number) => {
    const category = rules.select(n) as keyof PluralForms;
    const template =
      (n === 0 ? forms.zero : undefined) ?? forms[category] ?? forms.other;
    return template.replaceAll("{count}", numbers.format(n));
  };
  // Text als CSS-String für `content`
  const cssString = (text: string) => JSON.stringify(text);

  // Hinweis je Mensa: Gerichte zählen, die Ernährungsform oder
  // ausgeschlossene Zutaten ausblenden. Nur sichtbar, wenn > 0.
  const hints = () => {
    const diet = current.showVegan
      ? "vegan"
      : current.showVeggie
        ? "veggie"
        : "";
    const excluded = current.excluded;
    for (const group of document.querySelectorAll<HTMLElement>(
      "[data-mensa-group]"
    )) {
      let total = 0;
      for (const block of group.querySelectorAll<HTMLElement>(
        "[data-meal-block]"
      )) {
        let visible = 0;
        for (const meal of block.querySelectorAll<HTMLElement>("[data-meal]")) {
          if (
            (diet && !meal.hasAttribute(`data-${diet}`)) ||
            (meal.dataset.exclusions ?? "")
              .split(" ")
              .some((code) => excluded.includes(code))
          ) {
            total += 1;
          } else {
            visible += 1;
          }
        }
        block.toggleAttribute("data-all-hidden", visible === 0);
      }
      if (total === 0) {
        group.removeAttribute("data-show-all");
      }
      const note = group.querySelector<HTMLElement>("[data-hidden-note]");
      const text = note?.querySelector("[data-hidden-text]");
      const toggle = note?.querySelector("[data-hidden-toggle]");
      if (!(note && text && toggle)) {
        continue;
      }
      note.hidden = total === 0;
      if (group.hasAttribute("data-show-all")) {
        text.textContent = count(texts.shown, total);
        toggle.textContent = texts.hideAgain;
      } else {
        text.textContent = count(texts.hidden, total);
        toggle.textContent = texts.show;
      }
    }
  };

  const apply = (next: typeof state) => {
    current = next;
    const root = document.documentElement;
    const diet = next.showVegan ? "vegan" : next.showVeggie ? "veggie" : "";
    if (diet) {
      root.dataset.diet = diet;
    } else {
      delete root.dataset.diet;
    }
    // Sortierung (meal.css); keine Filterwirkung, daher kein Chip
    if (next.sort === "default") {
      delete root.dataset.sort;
    } else {
      root.dataset.sort = next.sort;
    }
    // Chips am Filter-Button (filter-fab.astro)
    root.toggleAttribute("data-filter-veggie", next.showVeggie);
    root.toggleAttribute("data-filter-vegan", next.showVegan);

    const ids = next.selectedMensen.filter((id) => SAFE_ID.test(id));
    let css = "";
    if (ids.length > 0) {
      const sel = ids.map((id) => `[data-mensa-id="${id}"]`).join(",");
      const none = `html:not(:has(#mealslist :is(${sel})))`;
      css =
        `:is([data-mensa-group],[data-mensa-jump]):not(:is(${sel})){display:none!important}` +
        `${none} :is(#mealslist,[data-mensa-nav]){display:none!important}` +
        `${none} [data-filter-empty]{display:contents!important}`;
    }
    // Chip „N Mensen“ (nicht bei „alle Mensen“ ausgewählt) und Punkt am
    // Filter-Button
    const mensaCount = next.selectedMensen.length;
    const mensaChip = mensaCount > 0 && mensaCount !== totalMensen;
    if (mensaChip) {
      css += `[data-chip="mensen"]{display:inline-flex!important}[data-chip="mensen"] [data-chip-label]::before{content:${cssString(count(texts.mensen, mensaCount))}}`;
    }
    // Ausgeschlossene Zutaten: Karten mit einem der Codes ausblenden, Chip
    // „Ohne N Zutaten“
    const excluded = next.excluded.filter((code) => excludable(code));
    root.toggleAttribute("data-filter-excluded", excluded.length > 0);
    if (excluded.length > 0) {
      const sel = excluded
        .map((code) => `[data-exclusions~="${code}"]`)
        .join(",");
      css +=
        `[data-meal]:is(${sel}):not([data-show-all] *){display:none!important}` +
        `[data-chip="excluded"]{display:inline-flex!important}[data-chip="excluded"] [data-chip-label]::before{content:${cssString(count(texts.excluded, excluded.length))}}`;
    }
    root.toggleAttribute(
      "data-filter-active",
      mensaChip || next.showVeggie || next.showVegan || excluded.length > 0
    );
    let style = document.getElementById("speisly-mensa-filter");
    if (!style) {
      style = document.createElement("style");
      style.id = "speisly-mensa-filter";
      document.head.append(style);
    }
    style.textContent = css;
    // Geänderte Filter gelten wieder überall („Anzeigen“ endet)
    for (const group of document.querySelectorAll("[data-show-all]")) {
      group.removeAttribute("data-show-all");
    }
    hints();
  };

  apply(state);
  window.speislyFilters = {
    // Sortierung und Codes sind oben geprüft
    initial: state as FilterState,
    read: read as () => FilterState,
    apply,
    refresh: hints,
    cookies: COOKIES,
  };
  // Zurück aus dem bfcache: Auf einer anderen Seite können sich die Filter
  // geändert haben (der Store zieht selbst nach, stores/filters.ts)
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      apply(read());
    }
  });
}

/** Texte für `filterBoot` aus den Wörterbüchern `filter` und `plan` */
export function filterBootTexts({
  t,
  locale,
}: Pick<I18n, "t" | "locale">): FilterBootTexts {
  return {
    intl: LOCALE_INFO[locale].intl,
    mensen: t.filter.fab.mensaChip,
    excluded: t.filter.fab.excludedChip,
    hidden: t.plan.hiddenNote.hidden,
    shown: t.plan.hiddenNote.shown,
    show: t.plan.hiddenNote.show,
    hideAgain: t.plan.hiddenNote.hideAgain,
  };
}
