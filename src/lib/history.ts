/**
 * Wie weit „Zurück“ (components/layout/back-button.astro) in der History
 * gehen darf, um auf einer anderen Seite von uns zu landen.
 */
type NavigationEntry = { index: number; url: string | null };
type NavigationLike = {
  currentEntry?: NavigationEntry | null;
  entries?: () => NavigationEntry[];
};

/** Seite, die eine von außen geöffnete ersetzt hat (Sprachwechsel) */
const REPLACED_ENTRY_KEY = "speisly-replaced-entry";

const navigationApi = () =>
  (window as Window & { navigation?: NavigationLike }).navigation;

const withoutHash = (url: string) => url.split("#")[0];

/**
 * Schritte zurück bis zur vorigen Seite von uns (negativ), 0 = keine.
 *
 * Navigation API zuerst: `entries()` enthält nur Einträge dieser Origin.
 * Einträge, die sich nur im Anker unterscheiden (Sprunglink), zählen nicht.
 * Ohne sie entscheidet der Referrer, aber nur, wenn es einen gibt: In manchen
 * Umgebungen (z. B. installierte App) fehlt er auch bei internen
 * Navigationen, dann landete „Zurück“ oben auf der Startseite statt an der
 * alten Stelle im Plan.
 */
export function stepsBack(): number {
  if (window.history.length <= 1) {
    return 0;
  }
  const navigation = navigationApi();
  const current = navigation?.currentEntry;
  if (current) {
    const here = withoutHash(window.location.href);
    const previous = (navigation?.entries?.() ?? [])
      .filter(({ index }) => index < current.index)
      .reverse()
      .find(({ url }) => !url || withoutHash(url) !== here);
    return previous ? previous.index - current.index : 0;
  }
  try {
    if (
      sessionStorage.getItem(REPLACED_ENTRY_KEY) ===
      withoutHash(window.location.href)
    ) {
      return 0;
    }
  } catch {
    // kein Speicher: weiter mit dem Referrer
  }
  if (!document.referrer) {
    return -1;
  }
  try {
    return new URL(document.referrer).origin === window.location.origin
      ? -1
      : 0;
  } catch {
    return 0;
  }
}

/**
 * Ersetzt die Seite (`location.replace`). Ohne Navigation API sähe die neue
 * wegen des Referrers wie eine interne Navigation aus; merken, wenn die
 * ersetzte von außen kam und davor also nichts von uns liegt.
 */
export function replacePage(href: string): void {
  try {
    if (stepsBack() === 0 && !navigationApi()) {
      sessionStorage.setItem(REPLACED_ENTRY_KEY, withoutHash(href));
    }
  } catch {
    // kein Speicher: „Zurück“ folgt dem Referrer
  }
  window.location.replace(href);
}
