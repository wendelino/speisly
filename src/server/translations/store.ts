import { and, eq, inArray, sql } from "drizzle-orm";
import type { Locale } from "@/i18n/locales";
import { dishTranslation, mensaMeal } from "@/lib/db/schema/schema";
import { db } from "../db";
import type { TranslationRow } from "./ai";
import { dishSource, extraSource, type SourceText } from "./text";

/** `inArray` mit sehr vielen Werten sprengt die Parametergrenze von Postgres */
const CHUNK = 1000;

function chunks<T>(list: T[]): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < list.length; i += CHUNK) {
    result.push(list.slice(i, i + CHUNK));
  }
  return result;
}

export type Translated = { name: string; subtitle: string };

/** Übersetzungen einer Sprache: Hash → Name + Untertitel */
export async function loadTranslations(
  hashes: string[],
  locale: Locale
): Promise<Map<string, Translated>> {
  const result = new Map<string, Translated>();
  for (const part of chunks([...new Set(hashes)])) {
    const rows = await db
      .select({
        hash: dishTranslation.sourceHash,
        name: dishTranslation.name,
        subtitle: dishTranslation.subtitle,
      })
      .from(dishTranslation)
      .where(
        and(
          inArray(dishTranslation.sourceHash, part),
          eq(dishTranslation.locale, locale)
        )
      );
    for (const { hash, ...text } of rows) {
      result.set(hash, text);
    }
  }
  return result;
}

/** Übersetzungen aller Sprachen: Hash → Sprache → Name + Untertitel */
export async function loadAllTranslations(
  hashes: string[]
): Promise<Map<string, Map<string, Translated>>> {
  const result = new Map<string, Map<string, Translated>>();
  for (const part of chunks([...new Set(hashes)])) {
    const rows = await db
      .select({
        hash: dishTranslation.sourceHash,
        locale: dishTranslation.locale,
        name: dishTranslation.name,
        subtitle: dishTranslation.subtitle,
      })
      .from(dishTranslation)
      .where(inArray(dishTranslation.sourceHash, part));
    for (const { hash, locale, ...text } of rows) {
      const byLocale = result.get(hash) ?? new Map<string, Translated>();
      byLocale.set(locale, text);
      result.set(hash, byLocale);
    }
  }
  return result;
}

/** Vorhandene Paare als `${hash}:${locale}` */
export async function existingPairs(hashes: string[]): Promise<Set<string>> {
  const result = new Set<string>();
  for (const part of chunks([...new Set(hashes)])) {
    const rows = await db
      .select({
        hash: dishTranslation.sourceHash,
        locale: dishTranslation.locale,
      })
      .from(dishTranslation)
      .where(inArray(dishTranslation.sourceHash, part));
    for (const row of rows) {
      result.add(`${row.hash}:${row.locale}`);
    }
  }
  return result;
}

/** Schreibt neue Übersetzungen; vorhandene bleiben (kein Überschreiben) */
export async function saveTranslations(rows: TranslationRow[]): Promise<void> {
  for (const part of chunks(rows)) {
    await db
      .insert(dishTranslation)
      .values(part.map((row) => ({ ...row, model: row.model.slice(0, 64) })))
      .onConflictDoNothing();
  }
}

/** Alle Sprachen eines Texts löschen („neu übersetzen“ im Admin) */
export async function deleteTranslations(hashes: string[]): Promise<number> {
  if (hashes.length === 0) {
    return 0;
  }
  const deleted = await db
    .delete(dishTranslation)
    .where(inArray(dishTranslation.sourceHash, hashes))
    .returning({ hash: dishTranslation.sourceHash });
  return deleted.length;
}

/** Alle Texte im Bestand: Name + Untertitel und Beilagen (Script) */
export async function loadSourceTexts(): Promise<SourceText[]> {
  const [dishes, extras] = await Promise.all([
    db
      .selectDistinct({ name: mensaMeal.name, subtitle: mensaMeal.subtitle })
      .from(mensaMeal),
    db.execute<{ extra: string }>(
      sql`select distinct unnest(${mensaMeal.extras}) as extra from ${mensaMeal}`
    ),
  ]);
  return [
    ...dishes.map((row) => dishSource(row.name, row.subtitle)),
    ...extras.rows
      .filter((row) => row.extra?.trim())
      .map((row) => extraSource(row.extra)),
  ];
}
