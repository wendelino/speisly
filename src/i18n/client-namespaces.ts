import type { Messages } from "./types";

/**
 * Namespaces, die Scripts und React-Komponenten im Browser brauchen. Die
 * Seite bettet sie als JSON ein (components/layout/i18n-data.astro), gelesen
 * über `clientI18n()` (client.ts). Nur aufnehmen, was wirklich im Browser
 * gebraucht wird: jede Seite trägt diese Texte mit.
 */
export const CLIENT_NAMESPACES = [
  "food",
  "ui",
  "calendar",
  "filter",
  "rating",
  "consent",
  "install",
  "errors",
  "mensa",
] as const satisfies readonly (keyof Messages)[];

export type ClientNamespace = (typeof CLIENT_NAMESPACES)[number];
export type ClientMessages = Pick<Messages, ClientNamespace>;
