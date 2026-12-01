# Datenpipeline: Gerichte, Texte und Schlüssel

Wie der Sync (`src/server/pipeline`) Gerichte, ihre Texte und die
Gerichtsschlüssel für Bewertungen und Favoriten behandelt, und warum.

## Ausgangslage

- **`food.id` der API ist eine Vorlage und kein Gericht.** Name und
  Untertitel werden pro Tag abgewandelt („mit Basmatireis“ → „mit Tomatenreis
  oder Couscous“), teils steht unter derselben ID ein anderes Gericht
  (Rinder- → Schweinegulasch). Alle Tagessuppen-IDs heißen „Tagessuppe“, die
  eigentliche Suppe steht im Untertitel. Innerhalb **einer** API-Antwort ist
  jede ID einheitlich, die Varianten unterscheiden sich nach Tag.
- Früher speicherte Speisly Name und Untertitel einmal je Gericht und
  überschrieb sie bei jedem Sync: Vergangene Tage zeigten den Text des
  letzten Syncs, Texte sprangen zwischen „today“- und „week“-Läufen hin und
  her, Bewertungen standen unter einem anderen Text als dem bewerteten.
- Der eindeutige Index `meal_unique` (Name + Untertitel + Bild) passte nicht
  zur API: Tagessuppen teilen sich ein Bild, Updates scheiterten bei jedem
  Sync.

**Gericht = `(data_source, src_id)`** (Index `meal_src_id_unique`), **der
Text gehört zur Ausgabe.** Verworfen: Identität = Name + Untertitel (jede
Beilagen-Variante würde ein eigenes Gericht, Bewertungen zerfielen) und
`src_id` + Name (Tagessuppen blieben zusammen, kleine Namensänderungen wie
„Pumpkin-Burger [15]“ spalteten). Bewertet wird deshalb am
Gerichtsschlüssel (unten).

## Umsetzung

- Migration `0017_serving_text`: `mensa_meal.name`/`subtitle`, `meal_unique`
  entfernt. Altdaten: ab 28.10.2026 exakt aus `api_response` (letzte Antwort
  je ID und Tag), davor aus `meal_change` rekonstruiert (Näherung). Vier
  Altgerichte ohne jeden Namen im Verlauf bleiben leer
- Sync: Text je Ausgabe mit Änderungslog an der Ausgabe,
  Gericht = Text der neuesten Ausgabe (`refreshMealText`), am Gericht selbst
  nur noch Bild und Preise. Leerer Name aus der API behält den bisherigen
  Text (Warnung „API sent servings without a name“), neue Gerichte ohne Namen
  werden übersprungen. Nur Studierendenpreis 0 überspringt ein Gericht
- Texte bereinigt beim Einlesen (`cleanDishText`/`cleanExtras` in
  pipeline/dish/text.ts): ohne Kennzeichnungen wie `[15]` oder `(F,A1)` und
  ohne Komma am Ende; Beilagen nur aus Codes entfallen. Texte ohne Treffer
  bleiben exakt gleich (Übersetzungs-Hash), der Gerichtsschlüssel ändert sich
  nicht. Migration `0024_clean_dish_text` bereinigt den Bestand genauso
  (`mensa_meal`, `meal`, `meal_rating.rated_*`, `dish_text.label`;
  `dish/clean.test.ts` vergleicht SQL und TypeScript)
- Anzeige: Tagesseiten und Detailseite (`?mmid=`) zeigen den Text der
  Ausgabe; fehlende Preise als „–“
- `drizzle/migrate.ts` schließt beim Start Läufe ab, die seit über 10 Minuten
  auf `running` stehen
- `tests/setup.ts`: Tests nutzen immer `https://api.example.test`, ihre
  `api_response`-Zeilen werden danach gelöscht, `error_log` wird auf den
  Stand vor den Tests zurückgesetzt

## Bewertungen am Gerichtsschlüssel

Die Quell-ID trennt nicht sauber, was bewertet wird: Unter einer
Tagessuppen-ID laufen viele verschiedene Suppen, dieselbe Suppe unter
mehreren IDs, und unter einer ID läuft gelegentlich ein anderes Gericht.
Bewertungen hängen deshalb am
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
  gelöscht wird nichts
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
   Je Lauf alle offenen Fälle in Anfragen zu höchstens 20 an eine
   OpenAI-kompatible API, bis zu 3 Kandidaten je Fall, Temperatur 0, Antwort als JSON. Envs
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
