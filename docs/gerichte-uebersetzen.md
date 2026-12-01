# Gerichtsnamen übersetzen (Datenbank)

Die Oberfläche ist übersetzt ([i18n.md](i18n.md)). Gerichtsnamen,
Untertitel und Beilagen kommen aber auf Deutsch aus der Speiseplan-API. Den
Bestand übersetzt einmalig ein Script per KI, danach übersetzt der Sync neue
Texte laufend. Code: `src/server/translations/`.

Sprachen: alle aus `src/i18n/locale-codes.mjs` außer `de`
(`TARGET_LOCALES` in `text.ts`).

## Was übersetzt wird

- `mensa_meal.name` + `mensa_meal.subtitle` als **Paar** (`kind = "dish"`):
  Der Untertitel („dazu Spätzle“) hängt sprachlich am Namen.
- `mensa_meal.extras` (Beilagen) einzeln (`kind = "extra"`, Untertitel leer).
- **Nicht:** Inhaltsstoffe und Allergene (fest übersetzt in
  `src/i18n/messages/*/ingredients.ts`), Mensa-Namen (Eigennamen),
  Kommentare von Nutzern.

## Datenmodell

Tabelle `dish_translation` (`src/lib/db/schema/schema.ts`, Migration
`0022_dish_translation`): Primärschlüssel `source_hash` + `locale`, dazu
`kind`, `name`, `subtitle`, `model` (`AI_TRANSLATE_MODEL` zum Zeitpunkt der
Übersetzung) und `created_at`.

`source_hash` ist sha256 von `${kind}\n${name}\n${subtitle}`, gebildet im
Code mit `hashOf({ kind, name, subtitle })` (`text.ts`). Nie ändern, sonst
gelten alle Übersetzungen als fehlend.

- **Schlüssel ist der exakte Originaltext:** Derselbe Text an vielen Tagen
  und in mehreren Mensen wird einmal übersetzt, ein Rückwechsel der API auf
  einen alten Text kostet nichts. Ein korrigierter Tippfehler bekommt eine
  eigene Übersetzung.
- **Nicht am Gerichtsschlüssel (`dish_key`):** Ein Schlüssel kann mehrere
  Texte haben, angezeigt (und übersetzt) wird immer der Text der Ausgabe.
- Keine Spalte an `mensa_meal`: Eine neue Sprache braucht keine neue Spalte.

## Script für den Bestand

```bash
bun --env-file=.env scripts/translate-dishes.ts                 # 5 neueste Texte
bun --env-file=.env scripts/translate-dishes.ts --limit 50
bun --env-file=.env scripts/translate-dishes.ts --all
bun --env-file=.env scripts/translate-dishes.ts --dry-run       # übersetzt und zeigt, schreibt nichts
… [--locale en,fr]
```

Braucht `DATABASE_URL`, `AI_API_URL` und `AI_API_TOKEN`. Ablauf in
`cli.ts` (getestet mit gefälschter KI, `cli.test.ts`):

- Ohne `--limit`/`--all` nur 5 Texte, neueste Ausgaben zuerst, damit man das
  Ergebnis erst ansieht. Je Text gibt das Script alle Sprachen und Links auf
  `/admin/meal/<id>` und die Tagesseite aus. `--all` und `--limit` nicht
  zusammen.
- Schon übersetzte Paare (Hash + Sprache) werden übersprungen, jeder Lauf
  macht mit den nächsten weiter.
- Ein kaputtes Paket bricht nichts ab: Es wird geloggt und beim nächsten
  Lauf erneut versucht. Exit-Code 0 ok, 1 falscher Aufruf, 2 Pakete
  gescheitert.
- Danach den Server bzw. Container neu starten: Der Route Cache lebt im
  Prozess.
- Modell zum Vergleichen vor den Befehl setzen
  (`AI_TRANSLATE_MODEL=… bun …`).

## KI-Aufruf

Derselbe OpenAI-kompatible Zugang wie die Zuordnung (`AI_API_URL`,
`AI_API_TOKEN`; gemeinsamer Chat-Aufruf in `src/server/ai-chat.ts`), eigenes
Modell `AI_TRANSLATE_MODEL` (Default `google/gemma-4-31B-it`, übersetzt
Arabisch und Chinesisch deutlich besser als Mistral Small).

Ein Aufruf übersetzt ein Paket von höchstens **20 Texten in alle fehlenden
Sprachen auf einmal** (`BATCH_SIZE` in `ai.ts`, Antwort ~4k Tokens bei 8
Sprachen), `temperature: 0`, Timeout 180 s. Texte mit denselben fehlenden
Sprachen gehen gemeinsam in Pakete (`run.ts`). Den Prompt mit den Regeln
(Eigennamen wie Soljanka oder Spätzle bleiben, Fleischart und vegan exakt,
`[15]`-Codes unverändert, Hocharabisch, vereinfachtes Chinesisch,
Ukrainisch ohne Russisch) enthält `ai.ts`.

**Prüfung vor dem Schreiben** (`rejectReason` in `ai.ts`), sonst verworfen
und beim nächsten Lauf erneut versucht:

- Name nicht leer, Name und Untertitel höchstens 255 Zeichen
- jeder `[…]`-Code aus dem Original steht auch in der Übersetzung
- ar/uk/zh: mindestens ein Zeichen der eigenen Schrift, keine fremde Schrift,
  keine stehengebliebenen lateinischen Wörter in Kleinbuchstaben
  (Abkürzungen wie BBQ erlaubt)
- übrige Sprachen: kein Arabisch, Kyrillisch oder Chinesisch

Geschrieben wird mit `insert … on conflict do nothing`.

## Im Sync

Stufe „Übersetzen“ nach dem Schreiben (`sync.ts`, aufgerufen aus
`src/server/pipeline/index.ts`): übersetzt die Texte **aller** Ausgaben im
Zeitraum, die noch keine Übersetzung haben, also auch, was beim letzten
Lauf scheiterte. Höchstens 200 Texte je Lauf (`MAX_TEXTS_PER_SYNC`), den
Rest übernimmt der nächste. Ohne KI passiert nichts, Fehler sind nur
Warnungen. Tage und Gerichte mit neuen Übersetzungen werden im Route Cache
invalidiert (die Tags gelten für alle Sprachen).

## Anzeige

- `localize.ts`: Nach der eigentlichen Abfrage werden die Übersetzungen
  gesammelt nachgeschlagen (eine zweite Abfrage über die Hashes, gecacht mit
  der Seite). Genutzt in Speiseplan, Detailseite (Name, Untertitel,
  Beilagen), Favoriten und Push „Favorit morgen“.
- Fehlt eine Übersetzung, bleibt der deutsche Text und bekommt `lang="de"`.
- Die Detailseite zeigt das Original klein darunter („Original: …“), damit
  man es an der Theke wiedererkennt.
- OG-Bild: übersetzter Name, für ar/uk/zh der englische (Schriften im Bild,
  `ogTextLocale` in `src/server/og/meal-og-image.tsx`).

## Admin

`/admin/meal/[id]` listet je Text alle Sprachen mit Modell und Datum.
„Neu übersetzen“ (`admin.ts`, Action `admin.retranslate`) löscht die
Übersetzungen eines Texts, übersetzt ihn sofort neu und invalidiert die
betroffenen Seiten. Kein Editieren. Die Übersicht zeigt in der Karte
„Umgebung“, ob die KI-Übersetzung eingerichtet ist.

## Datenschutz

An die KI gehen nur Gerichtsnamen und Beilagen vom Speiseplan, serverseitig
und ohne Bezug zu einer Nutzeranfrage. Das sind keine personenbezogenen
Daten, die Datenschutzerklärung muss den KI-Dienst daher nicht nennen.
