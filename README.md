# Speisly

**Speisly** ist eine Open-Source-Webanwendung für Studierende der Martin-Luther-Universität Halle-Wittenberg (MLU Halle), die aktuelle Speisepläne der Universitätsmensen übersichtlich und benutzerfreundlich präsentiert.

## Über das Projekt

Speisly wurde entwickelt, um Studierenden der MLU Halle einen einfachen und schnellen Zugang zu den aktuellen Speiseplänen der Mensen zu ermöglichen. Die Anwendung bietet eine moderne, responsive Benutzeroberfläche und kann als Progressive Web App (PWA) installiert werden.

## Features

- **Aktuelle Speisepläne** – Zeigt die Speisepläne aller MLU Halle Mensen
- **Filterung** – Filterung nach Mensen, Tagen und Ernährungspräferenzen (vegetarisch, vegan), gespeichert im Browser; „Zutaten ausschließen“ blendet Gerichte mit gewählten Allergenen oder mit Schwein, Rind, Alkohol bzw. Gelatine aus (laut Kennzeichnung, `src/lib/exclusions.ts`)
- **Detaillierte Informationen** – Vollständige Angaben zu Gerichten, Zutaten und Preisen
- **Bewertungen** – Gerichte bewerten, aufgeschlüsselt nach Mensa und Ausgabe; Kommentare lassen sich liken und melden (Moderation siehe „Admin-Bereich“)
- **Mehrsprachig** – Oberfläche in 9 Sprachen (de, en, es, fr, it, tr, uk, ar, zh), siehe [`docs/i18n.md`](docs/i18n.md); Gerichtsnamen per KI übersetzt ([`docs/gerichte-uebersetzen.md`](docs/gerichte-uebersetzen.md))
- **Schutz vor Missbrauch** – Rate-Limits für Bewertungen, Kommentare, Likes, Meldungen und Kontakt-/Feedbackformular (`src/server/rate-limit.ts`): je Nutzer, je IP nur das Zehnfache (im eduroam teilen sich viele eine IP)
- **Sortierung** – Gerichte je Mensa nach Preis oder Bewertung (im Filter-Dialog)
- **Favoriten** – Gerichte merken, auf dem Speiseplan markiert, mit nächstem Termin unter `/favoriten`
- **Benachrichtigungen** – Web-Push am Vorabend, wenn ein Favorit auf dem Plan steht (optional, VAPID-Schlüssel nötig)
- **Meine Daten** – `/meine-daten`: eigene Bewertungen mit Kommentar-Status, vergebene Likes, Export als JSON und „Alle meine Daten löschen“ (ohne Konto, am Cookie des Browsers)
- **Preisgruppe** – unter „Meine Daten“ wählbar (Student\*in, Mitarbeiter\*in, Besucher\*in); Speiseplan, Detailseite und Preis-Sortierung zeigen dann diese Preise (`src/lib/price-group.ts`, Cookie, per CSS ohne Flackern)
- **Teilen** – Gerichte über das Teilen-Menü des Geräts oder als Link, mit Vorschaubild (`/og/meal/[id].jpg`)
- **PWA & Offline** – installierbar; der Service Worker hält die Speisepläne der nächsten Tage vor
- **Admin-Bereich** – Sync-Läufe, Fehler, Feedback, Kommentar-Moderation, Zuordnung der Gerichte (siehe „Admin-Bereich“)

## Tech Stack

- **[Astro 7](https://astro.build)** – Web-Framework: Seiten werden auf dem Server gerendert und gecacht, Server Islands für Statistiken, React nur für interaktive Dialoge
- **[TypeScript](https://www.typescriptlang.org/)** – Typsichere Entwicklung
- **[React 19](https://react.dev/)** – für Filter-, Kalender-, Bewertungs- und Cookie-Dialog (nach dem Seitenaufbau im Leerlauf vorgeladen)
- **[Tailwind CSS](https://tailwindcss.com/)** – Utility-first CSS Framework
- **[Drizzle ORM](https://orm.drizzle.team/)** – TypeScript ORM für Datenbankzugriffe
- **[PostgreSQL](https://www.postgresql.org/)** – Datenbank
- **[Bun](https://bun.sh/)** – Package Manager und Runtime
- **[Biome](https://biomejs.dev/)** – Linter und Formatter

## Voraussetzungen

- **Node.js** >= 22.12.0
- **Bun** – Package Manager und Runtime
- **PostgreSQL** Datenbank (für Produktion)

## Installation & Setup

### 1. Repository klonen

```bash
git clone https://github.com/wendelino/speisly.git
cd speisly
```

### 2. Dependencies installieren

```bash
bun install
```

### 3. Umgebungsvariablen konfigurieren

Erstelle eine `.env` Datei im Root-Verzeichnis (Vorlage: `.env.example`):

```bash
cp .env.example .env
```

### 4. Datenbank migrieren

```bash
bun db:migrate
```

### 5. Development Server starten

```bash
bun dev
```

Die Anwendung ist nun unter [http://localhost:4321](http://localhost:4321) erreichbar.

Für lokale Testdaten (ohne Zugriff auf die meine-mensa.de API):

```bash
bun scripts/dev/seed.ts
```

## Projektstruktur

```
speisly/
├── .github/workflows/     # CI: Checks, Image nach GHCR, Deploy; Rollback
├── server/                # Produktionsstart: Env-Prüfung, HTTP-Server, Komprimierung, Sprach-Umleitung, Cron
├── src/
│   ├── actions/           # Astro Actions (Bewertungen, Kommentare, Meldungen, Favoriten, Push, Meine Daten, Feedback, Admin)
│   ├── components/        # Astro-Komponenten (nach Bereich: day, filter, meal, rating, admin, …), React nur für Dialoge
│   │   └── ui/            # wiederverwendbare Bausteine (Design-System)
│   ├── i18n/              # Sprachen, Wörterbücher, Routen je Sprache
│   ├── layouts/
│   ├── middleware.ts      # CSRF-Schutz, Sprache, Tages-Routen, Admin-Schutz, Browser-Cache-Header
│   ├── pages/             # Routen (siehe unten)
│   ├── server/            # nur Server: DB, Queries, Cache-Regeln, Sync, Bilder, Moderation, Push
│   │   ├── pipeline/      # Sync mit der meine-mensa.de API, Zuordnung der Gerichte (dish/)
│   │   ├── translations/  # KI-Übersetzung der Gerichtsnamen
│   │   ├── images/        # Bildvarianten (WebP) aus dem Sync
│   │   └── og/            # Vorschaubilder (OpenGraph)
│   ├── service-worker/    # Service Worker (ausgeliefert unter /sw.js)
│   ├── stores/            # nanostores (Filter, Dialog-Zustand)
│   ├── styles/            # globals.css, meal.css, components.css
│   └── lib/               # gemeinsame Hilfsfunktionen, DB-Schema
├── drizzle/               # Datenbank-Migrationen
├── scripts/               # Seed-Daten, Bild-Backfill, Übersetzung des Bestands, Messung, E2E-Smoke-Test, CI und Image-Build
├── tests/                 # Tests außerhalb von src/ (Setup für bun test)
└── public/                # Statische Assets
```

**Routen:**

| Route | Inhalt |
|---|---|
| `/`, `/day/[date]` | Speiseplan heute bzw. an einem Tag |
| `/meal/[mealId]` | Detailseite (`?mmid=` wählt die Ausgabe) |
| `/favoriten`, `/meine-daten` | Favoriten, eigene Daten und Preisgruppe |
| `/kontakt`, `/feedback`, `/datenschutz`, `/impressum`, `/offline` | Formulare, Rechtstexte, Offline-Seite |
| `/en/…`, `/fr/…` usw. | dieselben Seiten in den anderen Sprachen ([`docs/i18n.md`](docs/i18n.md)) |
| `/admin/*` | Admin-Bereich (siehe unten) |
| `/og/meal/[mealId].jpg` | Vorschaubild zum Teilen, im Route Cache |
| `/img/[file]` | Bildvarianten aus `IMAGE_DIR` |
| `/sw.js`, `/manifest.webmanifest` | Service Worker, Web-App-Manifest |
| `POST /api/sync`, `POST /api/notify` | Sync bzw. Push „Favorit morgen“ (Bearer-Token, siehe „Datensync“) |
| `POST /api/moderate` | Kommentar freigeben/ablehnen aus der Admin-Benachrichtigung (signiertes Token statt Session) |
| `GET /api/health` | Healthcheck mit Version (`no-store`, ohne DB) |

## UI & Design-System

- **Tokens** (Farben, Radien, Schatten, Animationen) in `src/styles/globals.css`: warme Creme-Flächen, die Marken-Beere als Primärfarbe und verspielte Akzente (`sun`, `mint`, `sky`, `peach`, `rose`).
- **Schrift:** Fließtext in der Systemschrift, Überschriften und Preise in [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) (self-hosted, `astro.config.mjs`).
- **Bausteine** in `src/components/ui/`: Astro-Komponenten ohne JS (`button`, `badge`, `card`, `chip`, `field`, `flag`, `tabs`/`tab-panel`, `stat`, `stars`, `meter`, `note`, `empty-state`, `icon-blob`, `prose`, `skeleton`) und die React-Primitives für Dialoge (shadcn/Radix). Button- und Feld-Stile kommen für beide aus `ui/variants.ts`.
- **CSS:** ein gemeinsames Stylesheet für alle Seiten (`globals.css` mit `meal.css` und `components.css`), keine `<style>`-Blöcke in Komponenten. Gerichtskarten nutzen kurze Klassen aus `meal.css` (die Karte steht ~90× auf einer Seite, das hält das HTML klein).
- **Kein React beim Laden:** Formulare (Kontakt, Feedback) sind natives HTML mit kleinem Script, die React-Dialoge (Filter, Kalender, Bewerten, Cookie-Einstellungen) lädt die Seite erst nach dem `load`-Event im Leerlauf vor (oder früher bei Hover, Touch, Fokus) und rendert sie geschlossen vor, damit sie beim ersten Antippen sofort aufgehen (`lib/load-on-intent.ts`, `components/on-demand.tsx`, Abwägung in [`docs/perf-stack.md`](docs/perf-stack.md), B2).
- **Bilder** sind nie per CSS ausgeblendet: Aus dem Cache stehen sie beim Seitenwechsel sofort da. Ein Skeleton erscheint nur, wenn ein Bild nach 300 ms noch lädt. View Transitions laufen nur zwischen Gerichtskarte und Detailseite.
- Speiseplan: Tagesauswahl und Mensa-Sprungmarken stehen in einer Toolbar (`meal/plan-toolbar.astro`), die ab `md` ganz sticky ist; auf dem Handy klebt nur die Leiste mit den Mensa-Sprungmarken. Die sichtbare Mensa ist markiert.
- Dialoge (`ui/drawer.tsx`) sind auf dem Handy Drawer: Bottom-Sheets, die sich wegziehen lassen (Feder-Animation mit [motion](https://motion.dev), Schließen ab 30 % Weg oder 400 px/s), auf Radix Dialog aufgebaut (Fokusfalle, Escape, Screenreader). Ab `sm` zentriert. Animationen respektieren `prefers-reduced-motion`. Keine Emojis in Texten.

## Datensync (`src/server/pipeline`)

Der Sync gleicht den Speiseplan mit der API von [meine-mensa.de](https://meine-mensa.de) ab (`index.ts`): API lesen, Änderungen im Speicher planen (`plan.ts`), neuen Gerichtstexten ihren Gerichtsschlüssel zuordnen (`dish/`, siehe [`docs/datenpipeline.md`](docs/datenpipeline.md)), alles in einer Transaktion schreiben (`db.ts`), dann fehlende Übersetzungen der Texte per KI ergänzen (`src/server/translations`, optional, siehe [`docs/gerichte-uebersetzen.md`](docs/gerichte-uebersetzen.md)). Danach erzeugt er fehlende Bildvarianten, invalidiert genau die gecachten Seiten, die sich geändert haben, und wärmt die wichtigsten Seiten vor. Jeder Lauf steht mit Zahlen und Fehlern unter `/admin/sync`.

**KI (optional, `AI_API_URL`, `AI_API_TOKEN`):** OpenAI-kompatible API, gesendet werden nur Gerichtsnamen. `AI_MODEL` entscheidet Zuordnungen im Graubereich, `AI_TRANSLATE_MODEL` übersetzt. Ohne KI zählen nur exakte Treffer und Tippfehler, und die Seiten zeigen deutsche Gerichtsnamen. Probeaufruf im Admin (Übersicht, Karte „Umgebung“). Den Bestand übersetzt einmalig `bun --env-file=.env scripts/translate-dishes.ts` (ohne Angabe nur 5 Texte zum Ansehen, `--all` für alles).

Ausgelöst wird er per Cron im Server-Prozess (siehe unten) oder manuell:

```bash
# Token: aus dem Server-Log ([server] API_BEARER_TOKEN=…), neu bei jedem Start
curl -X POST -H "Authorization: Bearer $API_BEARER_TOKEN" \
  -H "Content-Type: application/json" \
  "http://localhost:4321/api/sync?scope=week"   # today | week | midnight | warm
```

| Scope | Was passiert |
|---|---|
| `today` | Speiseplan von heute abgleichen |
| `week` | heute bis +7 Tage abgleichen |
| `midnight` | kein Sync; Startseite neu, Seiten vorwärmen |
| `warm` | nur Seiten vorwärmen |

`Content-Type: application/json` ist Pflicht: Ohne Content-Type behandelt der CSRF-Schutz (`src/server/origin-check.ts`) den POST wie ein Formular von außen und antwortet mit 403.

`API_BEARER_TOKEN` (Schutz für `/api/sync` und `/api/notify`) wird nicht gesetzt: Der Server erzeugt bei jedem Start ein zufälliges Token und schreibt es ins Log. Cron und Start-Sync nutzen es intern. Unter `astro dev` gibt es keins, beide Endpunkte antworten dort mit 401.

**Schutz vor Datenverlust:** Gerichte, die die API nicht mehr liefert, entfernt der Sync nur an Tagen, für die die API überhaupt Einträge hat. Bewertungen bleiben dabei erhalten: Mensa und Tag stehen in der Bewertung selbst. Würde ein Sync mehr als die Hälfte der Ausgaben im Zeitraum entfernen, entfernt er nichts und meldet sich sofort (Telegram, Admin-Push). Nach Prüfung lässt sich die Löschung mit `&force=1` erzwingen.

## Build & Betrieb

### Production Build und Start

```bash
bun run build
bun run start        # prüft die Umgebung, migriert die DB, startet den Server
```

**Start-Reihenfolge:** `bun run start` prüft zuerst die Umgebungsvariablen (`server/check-env.mjs`), migriert dann die Datenbank aus `DATABASE_URL` (`bun run db:migrate`, eingespielte Migrationen werden übersprungen) und startet danach den Server. Fehlt eine Variable, schlägt die Migration fehl oder ist die Datenbank nicht erreichbar, beendet sich der Prozess mit Exit-Code 1 (in Produktion ist die Seite dann offline, siehe „Deployment“). Der Build braucht weder Datenbank noch Umgebungsvariablen.

Docker lokal (Image wie in CI, Env aus `.env`):

```bash
docker build --secret id=astro_key,env=ASTRO_KEY -t speisly .
docker run --rm --env-file .env -e IMAGE_DIR=/data/img -p 4321:4321 -v speisly-img:/data/img speisly
```

**Schlankes Image (~250 MB statt ~590 MB):** Der Server-Build bündelt alle Abhängigkeiten (`vite.ssr.noExternal` in `astro.config.mjs`), die Start-Scripts bündelt `bun build` nach `start/`. In `node_modules` des Images liegen nur noch Pakete mit nativem Code (`sharp`, `@resvg/resvg-js`) und was Migration und Bild-Backfill brauchen (`drizzle-orm`, `pg`), zusammen ~60 MB; die Liste steht in `scripts/build/runtime-package.ts`. Folgen:

- Kommt ein Paket mit nativem Code dazu, gehört es in `vite.ssr.external` **und** in `runtime-package.ts`.
- Server-Code darf zur Laufzeit keine Dateien aus `node_modules` lesen (`require.resolve`, `readFile` auf Paketpfade), sie fehlen im Image. Dateien beim Build einbinden, z. B. mit `?inline` (so die Schriften des OG-Bilds).
- Nach Änderungen an Abhängigkeiten das Image bauen und `scripts/e2e/smoke.ts` dagegen laufen lassen.

`bun run start` startet `server/index.mjs`:

- **HTTP-Server** mit dem Handler von `@astrojs/node` (statische Dateien + SSR) auf `HOST`:`PORT` (Default `0.0.0.0:4321`).
- **Sprach-Umleitung** beim Einstieg von außen (302 in die gewählte bzw. Browsersprache), noch vor dem Route Cache (`server/locale-redirect.mjs`, siehe [`docs/i18n.md`](docs/i18n.md)).
- **Komprimierung** (Brotli/gzip) für HTML, JS, CSS, JSON. Komprimierte Fassungen gecachter Seiten werden wiederverwendet. Ein Reverse Proxy davor muss nicht zusätzlich komprimieren.
- **Cache-Control für Icons** aus `public/` (ein Tag frisch, danach im Hintergrund neu).
- **Sicherheits-Header** auf jeder Antwort (`server/security-headers.mjs`): CSP (mit `'unsafe-inline'` wegen der Boot-Scripts, Umami-Host aus `UMAMI_SCRIPT_URL` erlaubt), HSTS (nur bei HTTPS-`SITE_URL`), `X-Frame-Options: DENY`, `nosniff`, Referrer- und Permissions-Policy.
- **Start-Sync** direkt nach dem Start: ein `week`-Sync (heute bis +7, mit Bildvarianten), danach das Vorwärmen von `/` und `/day/<heute…+7>` in allen 9 Sprachen (`src/server/prewarm.ts`). Der Server nimmt währenddessen schon Anfragen an.
- **Cron** (Europe/Berlin, `server/cron.mjs`): `today` um 7:17, 10:17 und 17:17 (Mo–Fr), `week` um 2:17 (So–Do), `midnight` um 0:01, `notify` um 18:00 (So–Do, `POST /api/notify`: Push für Favoriten des nächsten Tages).
- `CRON_DISABLED=1` schaltet Cron und Start-Sync ab, z. B. für eine zweite Instanz. Ein manueller `/api/sync` wärmt trotzdem vor.
- Beendet sich sauber bei `SIGTERM`/`SIGINT`.

### Caching

- **Route Cache:** Gerenderte Seiten, Server Islands und OG-Bilder liegen im Speicher des Server-Prozesses (Astro Route Cache, `memoryCache` mit höchstens 2 000 Einträgen in `astro.config.mjs`). Es ist die einzige Cache-Ebene für Seiten, nichts wird beim Build vorgerendert.
  - Ein Treffer kostet keinen Render und keine DB-Abfrage.
  - Regeln und Laufzeiten: `src/server/cache-policy.ts`. Alles „heute“-Abhängige (Startseite, Tagesseiten mit Tagesauswahl) läuft spätestens um Mitternacht (Berlin) ab, auch `swr` reicht nicht darüber hinaus.
  - Invalidiert wird gezielt über Tags (`src/server/cache-tags.ts`): nach dem Sync nur geänderte Tage und Gerichte, bei Bewertungen, Likes und Moderation nur der betroffene Gerichtsschlüssel. Jede Sprache ist ein eigener Eintrag, die Tags treffen alle Sprachen.
  - Zum Schlüssel zählen nur die Query-Parameter `mmid`, `v` und die der Server Islands; andere werden ignoriert, damit ausgedachte Parameter keine Einträge und Renders erzeugen.
  - Der Cache gehört zum Prozess: Nach einem Neustart ist er leer, der Start-Sync wärmt ihn wieder vor. Mehrere Instanzen bräuchten einen gemeinsamen Cache-Provider und Cron nur auf einer.
- **Browser:** HTML fragt der Browser immer neu an (`max-age=0, must-revalidate`, dank ETag meist nur ein 304). Server Islands (`/_server-islands/…`) eine Stunde, Icons und Manifest einen Tag. Assets unter `/_astro/` und Bilder unter `/img/` sind `immutable`. API und Actions: `no-store`.

### Bilder

Gerichtsbilder werden beim Sync einmal aus der Mediathek von meine-mensa.de geladen (`IMAGE_SOURCE_URL`, Default in `env-schema.mjs`) und als WebP (240 und 800 px; kein AVIF, das blockiert der iOS-Blockierungsmodus) in `IMAGE_DIR` abgelegt (Default `./data/img`, in Produktion ein persistentes Volume). Ausgeliefert werden sie unter `/img/…` mit einjährigem Browser-Cache. Solange es für ein Bild keine Varianten gibt, zeigt die Seite das Original.

Der Sync deckt heute bis +7 Tage ab. Für ältere Gerichte (z. B. nach dem Verlust des Volumes) einmalig:

```bash
IMAGE_DIR=/data/img bun scripts/images/backfill.ts   # optional: --since 2026-01-01
```

Im Container (Produktion) sind alle Variablen schon gesetzt: in Dokploy im Terminal des Containers `bun scripts/images/backfill.ts` ausführen, oder auf dem Server `docker exec -it speisly-<version> bun scripts/images/backfill.ts` (Containername `speisly-<IMAGE_TAG>`, `docker ps` zeigt ihn).

### Umgebungsvariablen

Vorlage mit Kommentaren: `.env.example`, vollständige Liste mit Regeln und Defaults: `env-schema.mjs`. Bun lädt `.env` automatisch.

**Alles wird erst zur Laufzeit gelesen, nichts beim Build.** Ein Build (bzw. ein Image) läuft so unverändert in Produktion und Preview. `server/index.mjs` prüft beim Start alle Werte: Fehlt eine Pflichtangabe oder ist sie ungültig, beendet sich der Server mit Exit-Code 1 und nennt die betroffenen Variablen (nie ihre Werte). Leere Werte zählen als nicht gesetzt.

- **Pflicht:** `SITE_URL`, `DATABASE_URL`, `JWT_SECRET`, `IP_HASH_SECRET`.
- **Mit Default, nur zum Überschreiben** (z. B. gegen einen Mock): `MEINE_MENSA_API_URL` (`https://meine-mensa.de/api`) und `IMAGE_SOURCE_URL` zeigen auf meine-mensa.de, `ALLERGEN_INFO_URL` auf die Allergen-Seite des Studentenwerks, außerdem `IMAGE_DIR`, `ADMIN_GROUP`, `AI_MODEL`, `AI_TRANSLATE_MODEL`.
- **Optionale Dienste** sind ohne ihre Werte abgeschaltet, die App läuft trotzdem: Admin-Login (`OIDC_*`), Web-Push (`VAPID_*`; ungültige Schlüssel schalten Push ab, Log `[push] VAPID ungültig`), Telegram, Umami, KI (`AI_*`). Ohne `LEGAL_NAME` und `LEGAL_ADDRESS` nennt `/datenschutz` nur das Kontaktformular. Welche Dienste aktiv sind, zeigt der Admin (Übersicht, Karte „Umgebung“).
- **Testumgebung:** `PREVIEW=true` setzt auf jeder Antwort `X-Robots-Tag: noindex, nofollow`, lässt die Sitemap aus `robots.txt` weg und schaltet Umami ab, damit Testbesuche nicht in der echten Statistik landen. Beim Livegang entfernen.

Sonderfälle, die nicht in `env-schema.mjs` stehen oder anders gelesen werden:

| Variable | Bedeutung |
|---|---|
| `ASTRO_KEY` | **Die einzige Angabe beim Build** (`bunx astro create-key`, im Docker-Build als Secret `astro_key`): Schlüssel für Server-Island-Props. Ohne ihn erzeugt jeder Build einen neuen; offene Tabs können nach einem Deploy die Angebotshistorie dann nicht nachladen |
| `API_BEARER_TOKEN` | wird nicht gesetzt, der Server erzeugt es bei jedem Start (siehe „Datensync“); ein gesetzter Wert wird überschrieben |
| `HOST`, `PORT` | nur `server/index.mjs`, Default `0.0.0.0:4321` |
| `CRON_DISABLED` | `1` = kein Cron und kein Start-Sync |
| `IMAGE_TAG` | nur `docker-compose.yml`: Tag des Images (Default `latest`), auch im Containernamen `speisly-<IMAGE_TAG>`. In Produktion setzt ihn CI bei jedem Deploy auf die Release-Version (siehe „Deployment“) |

### Deployment (GitHub Actions + Dokploy)

**Ablauf:** Ein PR bekommt Lint und Typecheck (`.github/workflows/ci.yml`). Ein Push auf `main` läuft dieselben Checks, baut dann das Image (linux/amd64) und pusht es nach GHCR (`ghcr.io/wendelino/speisly`, Tags `sha-<commit>` und `edge`). **Deployt wird nur ein Release** (siehe „Releases“): Dann bekommt das Image zusätzlich `<version>` (z. B. `0.4.0`), `<major>.<minor>` und `latest`, und CI deployt es über die Dokploy-API mit festem Tag. Auf dem Server wird nichts gebaut.

**Festes Tag statt `latest`:** Vor dem Deploy setzt `scripts/ci/dokploy-deploy.sh` in der Environment des Dienstes `IMAGE_TAG=<version>` (die übrigen Zeilen bleiben unverändert) und wartet danach, bis `<SITE_URL>/api/health` genau diese Version meldet. Läuft noch die alte Version (Image nicht gezogen, Start gescheitert), wird der CI-Lauf rot, statt still Erfolg zu melden. `latest` zeigt immer auf das letzte Release, Produktion nutzt es aber nicht.

**Update:** Dokploy betreibt `docker-compose.yml` als normalen Compose-Dienst (`docker compose up`). `pull_policy: always` sorgt dafür, dass jeder Deploy das Image neu aus GHCR zieht; ohne die Zeile bliebe ein lokal schon vorhandener Tag auf dem Stand des ersten Pulls. Der alte Container wird ersetzt, bis der neue migriert hat und läuft, ist die Seite kurz nicht erreichbar. Startet die neue Version nicht (fehlende Variable, Migration, Absturz), bleibt die Seite offline, bis der Fehler behoben ist oder der Rollback-Workflow eine ältere Version deployt. Ursache steht im Log des Containers (`docker logs speisly-<version>`).

**Rollback von Hand:** Actions → „Rollback“ → Run workflow mit einem vorhandenen Image-Tag, einer Version (`0.3.1`) oder einem Commit (`sha-82c8fa3`). Der Workflow prüft, dass es das Image gibt, setzt `IMAGE_TAG` und deployt; bei einer Version prüft er danach die Live-Version. `latest` bleibt unverändert, das nächste Release deployt wieder den neuesten Stand. Migrationen werden dabei nicht zurückgedreht, ein Rollback über eine Migration hinweg funktioniert also nur, solange die alte Version mit dem neuen Schema zurechtkommt.

#### Einmalige Einrichtung

1. **GitHub-Secrets** (Settings → Secrets and variables → Actions):
   - `ASTRO_KEY`: `bunx astro create-key`. Der einzige Wert, den der Build liest; danach nicht mehr wechseln, sonst können offene Tabs nach dem nächsten Deploy die Server Islands nicht nachladen.
   - `DOKPLOY_URL`: URL des Dokploy-Panels (muss aus GitHub erreichbar sein).
   - `DOKPLOY_API_KEY`: Dokploy → Settings → Profile → API/CLI.
   - `DOKPLOY_COMPOSE_ID`: ID des Compose-Dienstes (Swagger unter `<DOKPLOY_URL>/swagger` → `project.all`, oder aus der URL des Dienstes).
   - Ohne die drei Dokploy-Secrets wird nur gebaut, nicht deployt.
   - **Variable** (Tab „Variables“, kein Secret) `SITE_URL`: öffentliche URL der Seite. Damit prüft der Deploy die Live-Version, ohne sie gibt es nur eine Warnung.
   - Settings → Actions → General → „Allow GitHub Actions to create and approve pull requests“ einschalten, sonst kann release-please keinen Release-PR anlegen.
2. **Zugriff auf das private Image:** In GitHub einen Token (classic) mit nur `read:packages` anlegen und in Dokploy unter Settings → Registry eintragen: Registry `ghcr.io`, Nutzer = GitHub-Login, Passwort = Token.
3. **Compose-Dienst in Dokploy** anlegen:
   - Quelle: dieses Repository, Branch `main`, Datei `docker-compose.yml`, Typ **Docker Compose**.
   - **Autodeploy aus**, sonst deployt Dokploy schon beim Push, bevor das neue Image gebaut ist. Deploys löst CI aus.
   - Environment: alle Variablen aus `.env.example` (Pflichtwerte siehe `env-schema.mjs`). `IMAGE_DIR` und `ASTRO_KEY` werden hier nicht gebraucht (`IMAGE_DIR` ist in `docker-compose.yml` fest `/data/img`). `DATABASE_URL` zeigt auf den Postgres-Dienst im `dokploy-network` (z. B. `prod-db`).
   - Domains: Domain mit Port `4321` und HTTPS eintragen, Dokploy ergänzt die Traefik-Labels (prüfen unter „Preview Compose“).
4. **Erster Deploy:** Den Compose-Dienst deployen und prüfen: `curl -sI "$SITE_URL/" -H 'Accept-Encoding: br'` zeigt `content-encoding: br`, nach dem zweiten Aufruf `x-astro-cache: HIT`. Bildvarianten liegen im Volume `speisly-images`; für Gerichte vor dem ersten Sync optional den Backfill im Container laufen lassen (siehe „Bilder“), bis dahin zeigen die Seiten die Originalbilder.
5. **Nur eine Instanz mit Cron:** Laufen zwei Instanzen gegen dieselbe Datenbank, laufen Syncs und Pushes doppelt. Weitere Instanzen mit `CRON_DISABLED=1` starten.

### Releases

Versionen folgen [SemVer](https://semver.org) und entstehen mit [release-please](https://github.com/googleapis/release-please) aus den Commit-Nachrichten ([Conventional Commits](https://www.conventionalcommits.org/de/)):

1. Jeder Push auf `main` aktualisiert einen offenen PR „chore(main): release x.y.z“. Er erhöht die Version in `package.json` und ergänzt `CHANGELOG.md`: `feat:` → Minor, `fix:`/`perf:` → Patch, `feat!:` bzw. `BREAKING CHANGE:` → Major (vor 1.0: Minor). `docs:`, `build:`, `chore:` usw. lösen allein kein Release aus.
2. **Release = diesen PR mergen.** Danach legt CI den Tag `v<version>` und ein GitHub Release mit den Änderungen an, baut das Image mit den Versions-Tags und deployt es (siehe „Deployment“).
3. Die Version steht in der Fußzeile (Link auf das Release), in `/api/health` (`version`) und als `data-release` bei Umami.

Version von Hand vorgeben (z. B. für 1.0.0): leeren Commit mit `Release-As: 1.0.0` in der Nachricht auf `main` pushen. Konfiguration: `release-please-config.json`, aktuelle Version: `.release-please-manifest.json`. Den Release-PR legt der `GITHUB_TOKEN` an, deshalb laufen darauf keine CI-Checks; geprüft wird nach dem Merge auf `main`, vor dem Image-Build.

## Admin-Bereich

`/admin` (deutsch, nie gecacht, `noindex`). Login über den eigenen OIDC-Provider, nur Mitglieder der Gruppe `ADMIN_GROUP` (Claim `groups`); ohne `OIDC_ISSUER`, `OIDC_CLIENT_ID` und `OIDC_CLIENT_SECRET` ist der Bereich aus. Damit man angemeldet bleibt, muss der Client Refresh-Tokens bekommen (Scope `offline_access`, Grant `refresh_token`), sonst gilt die Session 8 h. Die Middleware schützt Seiten und Admin-Actions (`src/middleware.ts`, `src/server/admin.ts`).

| Seite | Inhalt |
|---|---|
| `/admin` | Übersicht: letzter Lauf je Scope, offene Fehler, Feedback, ungeprüfte Kommentare, Zuordnungen, Stand der Umgebung mit KI-Probeaufruf |
| `/admin/sync`, `/admin/sync/[id]` | Sync-Läufe mit Änderungen, entfernten Ausgaben, Fehlern und rohen API-Antworten (`/admin/api-response/[id]`) |
| `/admin/changes`, `/admin/change/[id]` | Gerichtsänderungen und entfernte Ausgaben, nach Feld filterbar |
| `/admin/meal/[id]` | ein Gericht mit Verlauf, Gerichtsschlüsseln, Ausgaben, Bewertungen, Übersetzungen („Neu übersetzen“) |
| `/admin/dishes` | Zuordnung der Texte zu Gerichtsschlüsseln: Vorschläge, Zusammenlegen, Trennen ([`docs/datenpipeline.md`](docs/datenpipeline.md)) |
| `/admin/comments` | Kommentare prüfen, Meldungen oben |
| `/admin/errors`, `/admin/feedback` | gruppierte Fehler, Feedback und Kontaktanfragen, offen oder erledigt |
| `/admin/search` | eine ID in allen Tabellen suchen |

**Meldungen an Admins** (`src/server/admin-notify.ts`): per Telegram und per Web-Push an jedes Gerät, das im Kontomenü „Push-Meldungen“ eingeschaltet hat. Gemeldet werden Fehler (`src/server/log.ts`), Sync-Läufe mit Fehlern (gesammelt je Lauf), Kommentare zur Prüfung sowie Feedback und Kontaktanfragen (im Push gekürzt, Telegram bekommt den vollen Text).

**Kommentar-Moderation** (`src/server/ratings.ts`, `src/server/comment-filter.ts`): Neue oder geänderte Kommentare ohne Treffer im Wortfilter sind sofort öffentlich und melden nichts. Mit Treffer werden sie zurückgehalten, und die Admins bekommen eine Meldung mit „Freigeben“/„Ablehnen“; der Service Worker führt das per `POST /api/moderate` mit einem signierten Token aus, ohne Admin-Session. Gemeldete Kommentare (Art. 16 DSA) sind sofort ausgeblendet und melden sich genauso. In `/admin/comments` steht jeder neue oder geänderte Kommentar als „ungeprüft“, bis er bestätigt oder abgelehnt ist.

## Tests

- `bun test` (`bun run test`): Unit- und Integrationstests, Preload `tests/setup.ts` (stellt `astro:env` bereit, optionale Dienste wie KI und Push sind aus).
- **Integrationstests nutzen die Datenbank aus `DATABASE_URL` und schreiben hinein**, ohne `DATABASE_URL` werden sie übersprungen. Einige erwarten Seed-Daten (`bun scripts/dev/seed.ts`). Was in `error_log` und `api_response` landet, räumt `tests/setup.ts` danach ab. Also eine lokale Entwicklungs-DB nehmen, nie Produktion.
- CI führt nur `bun run lint` und `bun run check` aus, keine Tests.
- **E2E-Smoke-Test** gegen einen laufenden Produktions-Build (lokal, Image oder Staging mit Seed-Daten, Token aus dessen Log): `API_BEARER_TOKEN=… bun scripts/e2e/smoke.ts --base https://staging…`. Er schreibt Testdaten, also **nicht gegen Produktion** laufen lassen.

## Beitragen

Wir freuen uns über Beiträge! Speisly ist ein Open-Source-Projekt für die Studierendenschaft der MLU Halle.

### Wie du beitragen kannst

1. **Issues melden** – Fehler oder Verbesserungsvorschläge als Issue erstellen
2. **Pull Requests** – Features oder Bugfixes implementieren
3. **Feedback geben** – Über die Feedback-Funktion in der App

### Entwicklungsworkflow

1. Fork das Repository
2. Erstelle einen Feature-Branch (`git checkout -b feat/mein-feature`)
3. Committe nach [Conventional Commits](https://www.conventionalcommits.org/de/) (`git commit -m 'feat: …'`), daraus entstehen Version und Changelog (siehe „Releases“)
4. Push zum Branch (`git push origin feat/mein-feature`)
5. Öffne einen Pull Request

## Scripts

- `bun dev` – Startet den Development Server
- `bun run build` – Erstellt einen Production Build
- `bun run start` – Prüft die Umgebung, migriert die Datenbank und startet den Production Server; bricht ab, wenn Prüfung oder Migration fehlschlägt
- `bun run check` – Typecheck (`astro check`)
- `bun run test` – Tests (Integrationstests schreiben in die DB aus `DATABASE_URL`, siehe „Tests“)
- `bun scripts/dev/seed.ts` – Testdaten für die lokale Datenbank
- `bun scripts/e2e/smoke.ts` – End-to-End-Smoke-Test gegen einen laufenden Server
- `bun scripts/images/backfill.ts` – Bildvarianten für ältere Gerichte (siehe „Bilder“)
- `bun --env-file=.env scripts/translate-dishes.ts` – Gerichtsnamen im Bestand übersetzen ([`docs/gerichte-uebersetzen.md`](docs/gerichte-uebersetzen.md))
- `bun scripts/perf/measure.ts` – Performance-Messung (siehe [`docs/perf-stack.md`](docs/perf-stack.md))
- `bun lint` – Führt Biome Linting aus
- `bun format` – Formatiert Code mit Biome
- `bun db:generate` – Generiert Drizzle-Migrationen
- `bun db:migrate` – Führt Datenbank-Migrationen aus

## Lizenz

Speisly steht unter der [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0, oder eine spätere Version). Du darfst den Code nutzen, ändern und weitergeben. Wer eine veränderte Fassung öffentlich betreibt (auch nur als Website), muss deren Quellcode unter derselben Lizenz zugänglich machen. Die Speisly-Fußzeile verlinkt dafür auf das Release im Repository.

## Links

- **Live-Version**: [speisly.de](https://speisly.de)
- **API-Dokumentation**: [meine-mensa.de/api](https://meine-mensa.de/api)

## Kontakt

Bei Fragen oder Anregungen kannst du uns über die Kontaktseite in der App erreichen oder ein Issue im Repository erstellen.

---

**Entwickelt für die Studierendenschaft der MLU Halle**
