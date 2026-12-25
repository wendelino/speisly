/**
 * Ziel eines Admin-Formulars: die Action auf der aktuellen Seite. `actions.x`
 * ist nur `?_action=…` und ersetzte sonst den ganzen Query-String, Filter und
 * Suche gingen nach dem Absenden verloren.
 */
export function formAction(url: URL, action: string): string {
  const params = new URLSearchParams(url.search);
  for (const [name, value] of new URL(action, url).searchParams) {
    params.set(name, value);
  }
  return `?${params}`;
}
