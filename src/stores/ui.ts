import { atom } from "nanostores";

/** Offen-Zustand der bei Bedarf geladenen Dialoge (components/on-demand.tsx) */
export const $filterDialogOpen = atom(false);
export const $calendarOpen = atom(false);
export const $ratingDialogOpen = atom(false);
export const $cookiePreferencesOpen = atom(false);
export const $installHintOpen = atom(false);
export const $mensaInfoOpen = atom(false);
/** Mensa im Info-Drawer (meal/mensa-info-drawer.tsx); bleibt nach dem Schließen stehen */
export const $mensaInfo = atom<{ slug: string; name: string } | null>(null);
