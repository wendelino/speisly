/**
 * Aufklappmenüs aus `<details>` (Sprachwahl, Admin-Kontomenü): schließen bei
 * Klick daneben oder Escape (Fokus dann zurück auf `<summary>`).
 */
export function closeMenusOnOutsideClick(selector: string): void {
  const openMenus = () =>
    document.querySelectorAll<HTMLDetailsElement>(`${selector}[open]`);
  document.addEventListener("click", (event) => {
    for (const menu of openMenus()) {
      if (!menu.contains(event.target as Node)) {
        menu.open = false;
      }
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }
    for (const menu of openMenus()) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  });
}
