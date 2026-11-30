# Gerichtsnamen übersetzen (Datenbank)

Die Oberfläche ist übersetzt ([i18n.md](i18n.md)). Gerichtsnamen,
Untertitel und Beilagen kommen aber auf Deutsch aus der Speiseplan-API. Ein
**einmaliges Script** übersetzt den Bestand per KI, danach übersetzt der
Sync neue Texte laufend. Code: `src/server/translations/`.

Ursprünglich als Auftrag geschrieben; umgesetzt wie unten beschrieben, mit
diesen Abweichungen bzw. Ergänzungen:

- Eigenes Modell für Übersetzungen: `AI_TRANSLATE_MODEL`, Default
  `google/gemma-4-31B-it`. Mistral Small (Zuordnung) übersetzte Arabisch
  und Chinesisch nur mäßig.
- Das Script übersetzt ohne Angabe nur 5 Texte (neueste Ausgaben zuerst)
  und zeigt sie mit Links auf Admin- und Tagesseite; mehr mit
  `--limit <n>`, alles mit `--all`. Ablauf in
  `src/server/translations/cli.ts`, getestet mit gefälschter KI
  (`cli.test.ts`).
- 20 Texte je Paket (Antwort ~4k Tokens bei 8 Sprachen), Timeout 180 s.
- Der Sync übersetzt höchstens 200 Texte je Lauf, den Rest der nächste.
- Strengere Prüfung: in ar/uk/zh keine fremde Schrift und keine
  stehengebliebenen lateinischen Wörter in Kleinbuchstaben (Abkürzungen wie
  BBQ erlaubt), in den lateinischen Sprachen kein Arabisch, Kyrillisch oder
  Chinesisch.
- „Neu übersetzen“ im Admin löscht und übersetzt sofort neu.
- Der Chat-Aufruf ist gemeinsam für Zuordnung und Übersetzung
  (`src/server/ai-chat.ts`, ohne `astro:env`). Das Script stellt
  `astro:env/server` selbst bereit (`scripts/lib/astro-env.ts`).
- Die Datenschutzerklärung ist noch nicht ergänzt (Wortlaut rechtlich
  geprüft, siehe Roadmap).

Sprachen: alle aus `src/i18n/locale-codes.mjs` außer `de`, also en, es, fr,
it, tr, uk, ar, zh.

## Bestand (lokale DB, Ende Nov. 2026)

- ca. 930 verschiedene Texte (Name + Untertitel) in `mensa_meal`, zusammen
  ca. 45 000 Zeichen
- ca. 250 verschiedene Beilagen (`mensa_meal.extras`)
- Mal 8 Sprachen sind das rund 9 000 Übersetzungen. Bei 30 Texten je
  Aufruf sind das etwa 300 KI-Aufrufe. Schneller und günstiger: alle 8
  Sprachen in einem Aufruf, siehe unten. Dann sind es etwa 40.

## Was übersetzt wird

1. `mensa_meal.name` + `mensa_meal.subtitle` als **Paar**: Der Untertitel
   („dazu Spätzle“) hängt sprachlich am Namen.
2. `mensa_meal.extras` (Beilagen, „Dazu gibt’s“) einzeln
3. **Nicht**: Inhaltsstoffe und Allergene (fest übersetzt in
   `src/i18n/messages/*/ingredients.ts`, nach Code), Mensa-Namen
   (Eigennamen), Kommentare von Nutzern.

## Datenmodell

Neue Tabelle `dish_translation`, Schlüssel ist der **exakte Originaltext**
(gehasht), nicht die Gericht-ID und nicht der Gerichtsschlüssel:

```ts
// src/lib/db/schema/schema.ts
export const dishTranslation = pgTable(
  "dish_translation",
  {
    /** sha256 von `${kind}\n${name}\n${subtitle}` (hex, 64 Zeichen) */
    sourceHash: varchar("source_hash", { length: 64 }).notNull(),
    locale: varchar("locale", { length: 8 }).notNull(),
    /** "dish" (Name + Untertitel) oder "extra" (Beilage, subtitle leer) */
    kind: varchar("kind", { length: 8 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
    /** Modell (AI_MODEL) zum Zeitpunkt der Übersetzung */
    model: varchar("model", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sourceHash, table.locale] })]
);
```

Warum so:

- **Hash des Originaltexts:** Gleiche Texte (dasselbe Gericht an vielen
  Tagen und in mehreren Mensen) werden nur einmal übersetzt. Ändert die API
  einen Text und wechselt später zurück, kostet das nichts
  (Roadmap-Schritt 4). Ein korrigierter Tippfehler bekommt eine eigene
  Übersetzung, das ist gewollt.
- **Nicht am Gerichtsschlüssel (`dish_key`):** Ein Schlüssel kann mehrere
  Texte haben (Tippfehler, von der KI als gleich erkannt, andere Beilage).
  Angezeigt wird immer der Text der Ausgabe, übersetzt wird also auch
  dieser.
- **Hash statt Text als Schlüssel:** Der Primärschlüssel bleibt kurz, und es
  gibt keinen Ärger mit 255-Zeichen-Grenzen im Index.
- Der Hash entsteht im Code (`node:crypto`), nicht in SQL. Für Abfragen gibt
  es eine Hilfsfunktion `translationHash(kind, name, subtitle)` in einem
  neuen Modul `src/server/translations/`.
- Migration mit `bun run db:generate --name dish_translation` (Muster:
  `drizzle/0021_push_locale.sql`).

Keine Spalte an `mensa_meal`: Dieselbe Übersetzung gilt für viele Zeilen,
und eine neue Sprache bräuchte sonst eine neue Spalte.

## Einmaliges Script

`scripts/translate-dishes.ts`, Aufruf
`bun --env-file=.env scripts/translate-dishes.ts [--locale en,fr] [--limit 100 | --all] [--dry-run]` (ohne `--limit`/`--all`: 5 Texte).

Ablauf:

1. Alle verschiedenen `(name, subtitle)` aus `mensa_meal` und alle
   verschiedenen Beilagen laden und je Text den Hash bilden.
2. Je Sprache die Hashes abziehen, die schon in `dish_translation` stehen.
   Das Script lässt sich also abbrechen und neu starten und macht weiter, wo
   es war.
3. In Paketen an die KI (s. u.). Antwort prüfen und mit
   `insert … on conflict do nothing` schreiben.
4. `--dry-run`: nur zählen (Texte je Sprache, geschätzte Aufrufe) und für 5
   Texte die Übersetzung ausgeben, ohne zu schreiben.
5. Am Ende alle Seiten-Caches ungültig machen. Der Route Cache lebt im
   Prozess, ein Neustart reicht. Läuft das Script gegen die
   Produktions-DB, danach neu deployen bzw. den Container neu starten.

Fortschritt und Fehler auf der Konsole, kein Abbruch bei einem kaputten
Paket: Das Paket wird geloggt und beim nächsten Lauf erneut versucht.

### KI-Aufruf

Den vorhandenen OpenAI-kompatiblen Zugang wiederverwenden:
`src/server/pipeline/dish/ai.ts` (`AI_API_URL`, `AI_API_TOKEN`, `AI_MODEL`,
Default `mistralai/Mistral-Small-4-119B-2603`, `completionsUrl()`, Timeout,
`response_format: json_schema`). Die Anfrage-Funktion `ask` dort ist
speziell für die Zuordnung. Für Übersetzungen eine eigene Funktion in
`src/server/translations/ai.ts` mit demselben Muster (Testbarkeit:
`fetch` injizierbar, wie in `ai.test.ts`).

Ein Aufruf übersetzt **ein Paket Texte in alle fehlenden Sprachen auf
einmal**. Das spart Aufrufe, und das Modell bleibt innerhalb eines Gerichts
konsistent. Etwa 25 Texte je Paket, `temperature: 0`.

Prompt-Eckpunkte (System):

- „Du übersetzt Gerichtsnamen einer deutschen Uni-Mensa für einen
  Speiseplan. Kurz, appetitlich, wie auf einer Speisekarte. Keine
  Erklärungen.“
- Eigennamen und etablierte Gerichtsnamen bleiben oder werden nur
  transkribiert: Soljanka, Currywurst, Spätzle, Maultaschen, Schnitzel,
  Chili sin Carne, Bami Goreng, Tikka Masala. Keine Erklärungen ergänzen,
  nichts erfinden.
- Zahlen und Kennzeichen in eckigen Klammern (`[15]`) unverändert lassen.
  Das sind Zusatzstoff-Codes aus der API.
- Fleischart, Fisch, vegan/vegetarisch **exakt** übertragen: Schwein, Rind,
  Geflügel, Pute, Lamm, Wild, Gelatine, Alkohol (wichtig für religiöse
  Speisevorschriften und Allergien).
- `subtitle` beginnt oft mit „dazu“ oder „mit“. In der Zielsprache
  natürlich formulieren („served with …“), leerer Untertitel bleibt leer.
- Arabisch: Hocharabisch. Chinesisch: vereinfacht. Ukrainisch: kein
  Russisch.
- Antwort nur als JSON:
  `{"t":[{"id":"1","en":{"name":"…","subtitle":"…"},"fr":{…},…}]}`

Prüfen vor dem Schreiben:

- jede ID und jede angefragte Sprache vorhanden, `name` nicht leer, Länge
  ≤ 255
- `[15]`-Codes aus dem Original stehen auch in der Übersetzung, sonst
  verwerfen
- Sprache plausibel (z. B. für `ar` mindestens ein arabisches Zeichen, für
  `zh` ein CJK-Zeichen, für `uk` ein kyrillisches). Sonst verwerfen; der
  nächste Lauf versucht es erneut.

## Danach: laufend im Sync

Nicht Teil des einmaligen Scripts, aber gleich mitdenken, damit der Code
wiederverwendbar ist:

- Neue Pipeline-Stufe nach „Zuordnen“ (`src/server/pipeline/index.ts`):
  Texte der geschriebenen Ausgaben ohne Übersetzung sammeln und mit
  derselben Funktion übersetzen. Ein Aufruf je Paket, Fehler nur als
  Warnung loggen (wie `createAiJudge`). Ohne `AI_API_URL` passiert nichts.
- Betroffene Tage und Gerichte danach im Cache invalidieren
  (`tagsForSync`, `TAG.day`, `TAG.meal`). Die Tags gelten für alle
  Sprachen.
- Admin: Übersicht der Übersetzungen je Gericht (Seite `/admin/meal/[id]`),
  „neu übersetzen“ löscht die Zeilen eines Hashes. Kein Editieren
  (Roadmap).

## Anzeige

- Abfragen, die Gerichte für Seiten laden (`src/server/queries/meals.ts`,
  `meal.ts`, `favorites.ts`, Angebotshistorie), bekommen die Sprache als
  Parameter. Für `locale !== "de"` die Übersetzung nach der Abfrage
  gesammelt nachschlagen: Hashes der geladenen Texte bilden (der Hash
  entsteht im Code, ein Join in SQL geht deshalb nicht), eine Abfrage
  `where source_hash in (…) and locale = $1`, ersetzen. Bei ~90 Gerichten
  pro Tag ist das eine kleine zweite Abfrage, gecacht im Route Cache.
- Fehlt eine Übersetzung, wird der deutsche Text angezeigt. Das Markup hat
  schon `dir="auto"` (Kachel, Detailseite, Favoriten), deutscher Text in
  arabischen Seiten läuft also richtig.
- Das Original ist auf der Detailseite klein mit anzuzeigen („Original:
  Schweinegulasch Jäger Art“), damit man es an der Theke wiedererkennt.
  Text dafür in `t.meal`.
- `lang`-Attribut: Übersetzter Text hat die Sprache der Seite, der
  deutsche Fallback bekommt `lang="de"`.
- OG-Bild (`src/server/og/meal-og-image.tsx`) und Push-Texte („Favorit
  morgen“, `src/server/push.ts`) nutzen ebenfalls die übersetzten Namen.
- `meal.extras` auf der Detailseite: Übersetzung mit `kind = "extra"`.
- Filter und Suche arbeiten auf IDs bzw. Flags und brauchen nichts.

## Datenschutz

An die KI gehen nur Gerichtsnamen, keine Nutzerdaten. Die
Datenschutzerklärung (`src/components/legal/privacy-de.astro` und
`privacy-en.astro`) muss den KI-Dienst trotzdem nennen, sobald
`AI_API_URL` gesetzt ist. Das steht als offener Punkt in
`docs/roadmap.md`.

## Tests

- Einheit: Hash stabil; Prompt-Bau; Antwort-Prüfung (fehlende Sprache,
  verlorene `[15]`, falsche Schrift); Paketbildung (wie `ai.test.ts`, mit
  injiziertem `fetch`).
- Integration (lokale DB, wie `src/server/pipeline/sync.test.ts`): Script
  mit gefälschter KI zweimal laufen lassen. Beim zweiten Lauf darf keine
  Anfrage mehr rausgehen.
- Anzeige: `/en/day/…` zeigt die Übersetzung, ohne Eintrag den deutschen
  Text.
