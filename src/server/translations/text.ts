import { createHash } from "node:crypto";
import { LOCALES, type Locale } from "@/i18n/locales";

/**
 * Übersetzte Gerichtstexte (Tabelle `dish_translation`, Anleitung:
 * docs/gerichte-uebersetzen.md). Schlüssel ist der exakte Originaltext,
 * gehasht: Derselbe Text an vielen Tagen und in mehreren Mensen wird einmal
 * übersetzt, ein Rückwechsel der API auf einen alten Text kostet nichts.
 */

/** "dish": Name + Untertitel einer Ausgabe; "extra": eine Beilage */
export type TranslationKind = "dish" | "extra";

export type SourceText = {
  kind: TranslationKind;
  name: string;
  /** bei Beilagen immer leer */
  subtitle: string;
};

/** Sprachen, in die übersetzt wird: alle außer Deutsch */
export const TARGET_LOCALES: readonly Locale[] = LOCALES.filter(
  (locale) => locale !== "de"
);

/** sha256 von `${kind}\n${name}\n${subtitle}` (hex, 64 Zeichen) */
export function translationHash(
  kind: TranslationKind,
  name: string,
  subtitle = ""
): string {
  return createHash("sha256")
    .update(`${kind}\n${name}\n${subtitle}`)
    .digest("hex");
}

export const hashOf = (text: SourceText) =>
  translationHash(text.kind, text.name, text.subtitle);

export const dishSource = (name: string, subtitle: string): SourceText => ({
  kind: "dish",
  name,
  subtitle,
});

export const extraSource = (name: string): SourceText => ({
  kind: "extra",
  name,
  subtitle: "",
});

/** Texte einer Ausgabe: Name + Untertitel und jede Beilage */
export function servingSources(serving: {
  name: string;
  subtitle: string;
  extras: string[];
}): SourceText[] {
  return [
    dishSource(serving.name, serving.subtitle),
    ...serving.extras.map(extraSource),
  ];
}
