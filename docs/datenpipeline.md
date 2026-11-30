# Datenpipeline: Analyse (Roadmap Schritt 3)

Stand 29.11.2026, ausgewertet auf einer DB-Kopie (`speisly_dev`): 661 Gerichte,
14 445 Ausgaben (21.11.2024 bis 03.12.2026), 96 Bewertungen, 2 186 Einträge in
`meal_change`, 135 Sync-Läufe und 977 rohe API-Antworten (`api_response`, seit
28.10.2026). Alle Abfragen sind lesend, die Kopie ist unverändert.

## Kurzfassung

- **`food.id` der API ist eine Vorlage und kein Gericht.** Name und
  Untertitel werden pro Tag abgewandelt („mit Basmatireis“ → „mit Tomatenreis
  oder Couscous“), teils steht unter derselben ID ein anderes Gericht
  (1565 Rinder- → Schweinegulasch, 1723 Hähnchencurry → Hähnchenkeule,
  9 Pasta „Florentiner Art“ → Spätzlepfanne). Alle 22 Tagessuppen-IDs heißen
  „Tagessuppe“, die eigentliche Suppe steht im Untertitel.
- Speisly speichert Name und Untertitel **einmal je Gericht** und überschreibt
  sie bei jedem Sync. Folge: Vergangene Tage zeigen den Text des letzten Syncs.
  Gerade weichen **48 von 1 003 Ausgaben** seit dem 28.10. vom Text ab, den die
  API für diesen Tag geliefert hat (meist Tagessuppen und Beilagen).
- **Hin und her:** 45 % der Namens- und 39 % der Untertitel-Änderungen setzen
  den vorletzten Wert wieder ein. Seit dem neuen Sync (28.10.) sind es
  155 Namens- und Untertitel-Änderungen in 32 Tagen, davon 69 Rücksprünge.
- **Konflikte auf `meal_unique` bestätigt:** Der Index (Name + Untertitel +
  Bild) passt nicht zur API. Tagessuppen teilen sich ein Bild, also kollidiert
  jede Suppe, die einen Untertitel einer anderen Suppen-ID übernimmt.
  Aktuell schlägt bei jedem Sync das Update von 1884 „Bratapfel mit Marzipan“
  fehl (gleich wie 1885). Die Zuordnungen `k_suppe`/`apfel_strudel`/`pp_burger`
  in `MEAL_SRC_ID_MAPPINGS` sind Notlösungen für denselben Index.
- **Bewertungen:** 29 von 96 Bewertungen (14 nur beim Namen) hängen an
  Gerichten, deren Name oder Untertitel sich nach der Bewertung geändert hat.
  Der Kommentar steht dann unter einem anderen Text. Keine Bewertung ist
  verloren gegangen (`mensa_meal_id` ist überall gesetzt), Tagessuppen haben
  keine Bewertungen.
- **Favoriten** speicherten Gericht-IDs (localStorage, ein Push-Abo). Sie sind
  vom Namenswechsel nicht betroffen, zeigen aber den aktuellen Namen.
  (Inzwischen am Gerichtsschlüssel, siehe unten.)

## Was pro `food.id` schwankt

Ausgewertet über alle rohen API-Antworten (12 073 Einträge, 380 IDs):

| Feld | IDs mit mehreren Werten |
| --- | --- |
| Name oder Untertitel | 47 |
| nur Name | 14 |
| Bild | 17 |
| Zutaten (schon je Ausgabe gespeichert) | 75 |
| Preise | 0 |

Innerhalb **einer** Antwort ist jede ID einheitlich. Die Varianten
unterscheiden sich nach Tag, oder ein Tag wird nachträglich geändert (meist am
Tag selbst, z. B. 1587 „Spaghetti Napoli“ ↔ „Pasta Napoli“).

Woher die Änderungen in `meal_change` (Name/Untertitel, alle Zeit) kommen:

| Muster | Name | Untertitel |
| --- | --- | --- |
| gesamt | 674 | 1 114 |
| Rücksprung auf den vorletzten Wert | 317 | 437 |
| auf leer | 223 | 240 |
| von leer | 201 | 222 |
| nur Satzzeichen/Groß-Klein | 17 | 4 |

Leere Namen kamen bis Oktober vor (alter Sync), seit 28.10. nicht mehr.
Sieben Altgerichte (src 113, 1212, 1603, 1607, 1721, 1955, 1964) haben bis
heute einen leeren Namen. Der Sync würde einen leeren Namen weiterhin ungeprüft
übernehmen.

## Fehlerquellen

| Quelle | Befund |
| --- | --- |
| `meal_unique` | echt (siehe oben); verhindert Updates und neue Gerichte, die gleiche Variante bleibt bei jedem Sync hängen |
| Preis 0 | 1887/1888 (Christmas-Burger) und 2031 (Germknödel) ganz ohne Preis: richtig übersprungen. **2001 „Zitrus-Sesam-Tofu“** fehlt nur wegen Gästepreis 0 (2,90 €/5,60 €/0) |
| fehlgeschlagene Läufe | 2 × am 11.11. „Failed to fetch: Not Found“: `MEINE_MENSA_API_URL` ohne `/api` (Umstellung 1a), seitdem behoben |
| hängende Läufe | 2 Läufe `running` ohne Zeitraum (10.11., 19.11.), ohne API-Antwort. Wahrscheinlich abgebrochene Tests oder Neustarts. Es gibt kein Aufräumen beim Start |
| Tests | `bun test` schreibt in die DB aus `DATABASE_URL`. Testgerichte (990001 …) werden entfernt, ihre Einträge in `error_log` und `api_response` bleiben. Die offenen Fehler „Error updating/creating meal“ tragen deshalb Test-Kontext und überdecken echte Fälle |
| Gruppierung | `error_log` gruppiert nach Meldung: Von 38 bzw. 31 Auftreten ist nur der letzte Kontext sichtbar, betroffene Gerichte lassen sich nicht auflisten |

Telegram- und Admin-Push-Meldungen kommen aus `error_log` (3 von 16 gemeldet)
und zeigen dieselben Fälle.

## Vorschlag: Identität eines Gerichts

**Gericht = `(data_source, src_id)`**, so wie heute schon im eindeutigen Index
`meal_src_id_unique`. **Der Text gehört zur Ausgabe.**

1. `mensa_meal` bekommt `name` und `subtitle`: der Text, unter dem das Gericht
   an diesem Tag lief. Tagesseiten lesen ihn von dort, also zeigt jeder Tag den
   richtigen Text, auch rückwirkend.
2. `meal.name`/`meal.subtitle` = Text der neuesten Ausgabe (Detailseite,
   Favoriten, OG-Bild, Push, Admin). Der Sync setzt ihn nur aus dem neuesten
   Tag der Antwort. Damit fällt das Hin und Her zwischen „today“- und
   „week“-Läufen weg.
3. `meal_unique` entfällt. Er schützt vor nichts, was `src_id` nicht schon
   abdeckt, und ist die Ursache aller Konflikte. `MEAL_SRC_ID_MAPPINGS` bleibt
   für die bestehenden Zusammenlegungen, neue braucht es nicht.
4. Änderungslog: Name/Untertitel als Änderung **der Ausgabe**
   (`mensa_meal_id`) nur, wenn sich der Text desselben Tages ändert. Ein neuer
   Tag mit anderem Text ist keine Änderung.
5. Leerer Name aus der API: ungültig, bestehender Text bleibt (Warnung).
6. Preis 0: nur überspringen, wenn der Studierendenpreis 0 ist. Ein fehlender
   Gäste- oder Bedienstetenpreis wird angezeigt (z. B. „–“) statt das Gericht
   zu verwerfen.
7. Nebenbei: hängende `running`-Läufe beim Start als `failed` abschließen;
   Tests gegen eine eigene Test-DB oder ihre `error_log`-/`api_response`-Zeilen
   aufräumen.

Verworfene Alternativen:

- **Identität = Name + Untertitel:** Jede Beilagen-Variante („mit Käse“ /
  „mit Reibeschmelz überbacken“) würde ein eigenes Gericht, Bewertungen und
  Favoriten zerfielen. Bei 47 von 380 IDs passiert das schon in einem Monat.
- **Identität = `src_id` + Name:** Trennt Rinder- und Schweinegulasch, lässt
  aber alle Tagessuppen zusammen und spaltet bei kleinen Namensänderungen
  („Pumpkin-Burger“ / „Pumpkin-Burger [15]“). Bewertungen müssten mitwandern.
- **Echte Wechsel (anderes Gericht unter derselben ID) automatisch trennen:**
  Mit Text-Ähnlichkeit möglich, aber unsicher („Waldpilzpfanne“ →
  „Waldpilzragout“). Mit Text je Ausgabe zeigt jeder Tag ohnehin das richtige
  Gericht. Nur Bewertung und Detailseite bleiben zusammengelegt. Selten
  (≈ 6 IDs im Monat), daher vorerst nicht.

## Altdaten

Eine Migration füllt `mensa_meal.name`/`subtitle`:

- **ab 28.10.2026** exakt aus `api_response` (letzte Antwort je ID und Tag),
- **davor** aus `meal_change` rekonstruiert (Text, der zum Tag der Ausgabe galt),
  sonst der heutige Text des Gerichts. Wegen des Hin und Hers nur eine
  Näherung,
- die sieben leeren Namen aus dem letzten nicht leeren Wert in `meal_change`.

Ohne Migration bekämen alte Ausgaben einfach den heutigen Text (wie bisher
angezeigt), nur neue Ausgaben wären korrekt.

## Umsetzung

Entschieden: Vorschlag wie oben, Migration mit Rekonstruktion, fehlender
Gäste-/Bedienstetenpreis wird übernommen, alle drei Nebenbefunde mit erledigt.

- Migration `0017_serving_text`: `mensa_meal.name`/`subtitle`, `meal_unique`
  entfernt, Altdaten wie unter „Altdaten“ beschrieben. Auf der Kopie: 1 680
  von 14 445 Ausgaben haben jetzt einen anderen Text als ihr Gericht,
  26 Gerichte bekamen den Text ihrer neuesten Ausgabe. Vier Altgerichte ohne
  jeden Namen im Verlauf bleiben leer (src 1607, 1721, 1955, 1964; zuletzt bis
  März 2026 angeboten)
- Sync (heute `src/server/pipeline`): Text je Ausgabe mit Änderungslog an der Ausgabe,
  Gericht = Text der neuesten Ausgabe (`refreshMealText`), am Gericht selbst
  nur noch Bild und Preise. Leerer Name aus der API behält den bisherigen
  Text (Warnung „API sent servings without a name“), neue Gerichte ohne Namen
  werden übersprungen. Nur Studierendenpreis 0 überspringt ein Gericht
- Anzeige: Tagesseiten und Detailseite (`?mmid=`) zeigen den Text der
  Ausgabe; fehlende Preise als „–“
- `drizzle/migrate.ts` schließt beim Start Läufe ab, die seit über 10 Minuten
  auf `running` stehen
- `tests/setup.ts`: Tests nutzen immer `https://api.example.test`, ihre
  `api_response`-Zeilen werden danach gelöscht, `error_log` wird auf den
  Stand vor den Tests zurückgesetzt

## Bewertungen am Gerichtsschlüssel

Die Quell-ID trennt nicht sauber, was bewertet wird: Die 34 Tagessuppen-IDs
liefen mit 172 verschiedenen Suppen (5,6 je ID), 15 Suppen unter mehreren
IDs. Und unter einer ID läuft gelegentlich ein anderes Gericht
([Namensverlauf](datenpipeline-namen.md)). Bewertungen hängen deshalb am
**Gerichtsschlüssel** (`dish_key`, src/server/pipeline/dish/key.ts):

| Fall | Schlüssel |
| --- | --- |
| normales Gericht | Gericht + Name: Beilagen-Varianten bleiben zusammen, ein anderer Name ist ein anderes Gericht |
| Sammelname (Tagessuppe, Dessertteller, Pizza nach Tagesangebot) | Name + Untertitel, ohne Gericht: dieselbe Suppe unter allen IDs zusammen; ohne Untertitel wie ein normales Gericht |

Verglichen wird normalisiert: ohne Groß-/Kleinschreibung, Satzzeichen,
Leerzeichen und Marker wie `[15]`, Umlaute ausgeschrieben, nur ASCII (damit
die Postgres-Funktion unabhängig von der Locale gleich rechnet).

- Migration `0018_dish_key`: temporäre SQL-Funktionen
  `pg_temp.speisly_dish_text` und `pg_temp.speisly_dish_key` (rechnen wie
  pipeline/dish/text.ts und key.ts, existieren nur während der Migration;
  `pipeline/dish/key.test.ts` legt sie aus der Migration an und vergleicht),
  `dish_key` an `mensa_meal` und `meal_rating`,
  dazu `rated_name`/`rated_subtitle` an der Bewertung (aus ihrer Ausgabe, sonst
  aus dem Gericht). Eindeutig ist jetzt Nutzer + Schlüssel statt Nutzer +
  Gericht. Hätte ein Nutzer dieselbe Suppe unter zwei IDs bewertet, behält
  die neueste den gemeinsamen Schlüssel, die älteren bleiben an ihrem Gericht;
  gelöscht wird nichts. Auf der Kopie: 14 445 Ausgaben ergeben 824 Schlüssel
  (601 Gerichte), die 96 Bewertungen bleiben in ihren 54 Gruppen
- Bewerten: Text und Schlüssel kommen aus der Ausgabe in der DB. Bewertet
  jemand denselben Schlüssel an einer anderen Ausgabe (dieselbe Suppe an einem
  anderen Tag oder unter anderer ID), wird seine Bewertung aktualisiert und
  zieht dorthin um
- Anzeige: Sterne im Speiseplan, Detailseite (Statistik, Aufschlüsselung,
  Kommentare), OG-Bild und Cache-Tags (`ratings:`/`comments:`) gehen nach dem
  Schlüssel der gezeigten Ausgabe. Kommentare zeigen, wofür sie abgegeben
  wurden („Champignon-Creme-Suppe · 26.11.26 · Weinbergmensa“), „Meine Daten“
  zeigt den bewerteten Text
- Sync: Korrigiert die API den Text einer Ausgabe, ziehen ihre Bewertungen mit
  (Text und Schlüssel); hat der Nutzer den neuen Schlüssel schon bewertet,
  bleibt die Bewertung beim alten. Seit `dish_text` (unten) werden Schlüssel
  nicht mehr neu berechnet: Ausgaben mit unverändertem Text behalten ihren
  Schlüssel
- Favoriten hängen ebenfalls am Schlüssel (localStorage
  `speisly-favorite-dishes`, Push-Abo `push_subscription.favorites`). Gemerkt
  wird der Schlüssel der gezeigten Ausgabe; /favoriten zeigt Text und Termine
  aller Ausgaben mit dem Schlüssel, der Push „Favorit morgen“ vergleicht die
  Schlüssel der Ausgaben des Tages. Alte Favoriten (Gericht-IDs unter
  `speisly-favorites`) rechnet der Browser einmalig über die Action
  `favorites.migrate` um, die Push-Abos Migration `0019_favorites_dish_key`;
  beide nehmen den Schlüssel der neuesten Ausgabe des Gerichts. Schickt eine
  ältere Seite noch Gericht-IDs ans Push-Abo, rechnet der Server sie um.
  Ist eine Korrektur der API nur ein Tippfehler, bleibt der Schlüssel (siehe
  unten). Wechselt der Schlüssel wirklich und verschwindet der alte ganz,
  ziehen Favoriten (anders als Bewertungen) nicht mit: /favoriten entfernt
  ihn dann als unbekannt

## Zuordnung neuer Texte (`dish_text`)

Mit dem reinen Rechnen aus dem Text spaltete jeder Tippfehler ein Gericht
auf („Qiunoa-“ / „Quinoa-Erbsen-Frikadelle“: zwei Schlüssel, Bewertungen
getrennt). Seitdem entscheidet der Sync **einmal je Text**, zu welchem
Schlüssel er gehört, und speichert das in `dish_text` (Scope, normalisierter
Text, Schlüssel, Quelle, Ähnlichkeit, verglichener Text).

Ablauf (`src/server/pipeline`, Stufe „Zuordnen“ zwischen Planen und
Schreiben, Code in `pipeline/dish/`):

1. **Scope** (text.ts): normales Gericht `meal:<Gericht-ID>` mit dem Namen,
   Sammelname `text:<sammelname>` mit dem Untertitel. Sammelnamen werden auch
   mit Tippfehler erkannt („Tagesuppe“). Verglichen wird **nur innerhalb des
   Scopes**: derselbe Name unter einer anderen ID wird nicht zusammengeführt.
2. **Exakt** (match.ts): Text im Scope schon bekannt → dessen Schlüssel.
3. **Tippfehler** (similarity.ts): Ähnlichkeit = 1 − Editierabstand (OSA,
   Vertauschen zählt 1) / Länge des längeren Texts. Tippfehler, wenn
   Ähnlichkeit ≥ 0,90 **und** höchstens 2 Änderungen **und** kein
   Wächterwort (Rind, Schwein, Hähnchen, Fisch, Soja, Tofu, vegan, …) oder
   keine Zahl nur auf einer Seite. Der ähnlichste bekannte Text gewinnt.
4. **KI** (ai.ts, optional): Graubereich ab 0,75 ohne Wächterwort-Konflikt.
   Ein Aufruf je Lauf (20 Fälle je Anfrage) an eine OpenAI-kompatible API,
   bis zu 3 Kandidaten je Fall, Temperatur 0, Antwort als JSON. Envs
   `AI_API_URL`, `AI_API_TOKEN`, `AI_MODEL` (Default `mistralai/Mistral-Small-4-119B-2603`).
   Ohne Envs, bei Fehlern oder „null“: neues Gericht (Warnung im Log).
5. **Neu**: md5 von Scope und Text, wie in 0018.

Ausgaben mit unverändertem Text behalten ihren Schlüssel. Korrigiert die API
einen Text und ist es nur ein Tippfehler, bleibt der Schlüssel: Bewertungen
(nur der bewertete Text zieht mit), Favoriten und Push bleiben unverändert.
Im selben Lauf entschiedene Texte zählen für die folgenden als bekannt.

Beispiele aus dem Namensverlauf: zusammen „Qiunoa-/Quinoa-Erbsen-Frikadelle“,
„Ungarische/Ungarischer Gulaschtopf“, „Sojabolognese/Sojabologneseb“;
getrennt „Schweine-/Rindergulasch Jäger Art“, „Spaghetti/Pasta Napoli“,
„3er-/5er-Sushi“; KI-Fall „Waldpilzragout/Pilzragout mit Spätzle“.

- Migration `0020_dish_text`: Tabelle und Bestand aus `mensa_meal` (Quelle
  `bestand`, dieselbe Normalisierung wie 0018), dazu `dish_key_alias`.
  Bestehende Schlüssel bleiben unverändert; schon aufgespaltene Paare wie
  Qiunoa/Quinoa schlägt das Admin zum Zusammenlegen vor
- Admin (`/admin/dishes`, Gericht- und Lauf-Seite; pipeline/dish/curate.ts):
  **Zusammenlegen** zweier Schlüssel desselben Scopes verschiebt Texte,
  Ausgaben, Bewertungen (hat jemand beide bewertet, bleibt die am Ziel, die
  andere behält ihren Schlüssel) und Push-Favoriten; für Favoriten im Browser
  bleibt eine Umleitung (`dish_key_alias`), /favoriten schreibt sie um.
  **Trennen** gibt einem Text wieder seinen eigenen Schlüssel, seine Ausgaben
  und die Bewertungen dieses Texts ziehen mit. Beides wird mit Quelle `admin`
  gespeichert, der Sync hält sich danach daran. Danach werden die
  betroffenen Tage, Gerichte und Bewertungsseiten im Cache neu gerendert
- Grenzen und Wächterwörter: Konstanten in similarity.ts und match.ts
