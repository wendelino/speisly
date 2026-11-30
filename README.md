# Speisly

**Speisly** ist eine Open-Source-Webanwendung für Studierende der Martin-Luther-Universität Halle-Wittenberg (MLU Halle), die aktuelle Speisepläne der Universitätsmensen übersichtlich und benutzerfreundlich präsentiert.

## Über das Projekt

Speisly wurde entwickelt, um Studierenden der MLU Halle einen einfachen und schnellen Zugang zu den aktuellen Speiseplänen der Mensen zu ermöglichen. Die Anwendung bietet eine moderne, responsive Benutzeroberfläche und kann als Progressive Web App (PWA) installiert werden.

## Features

- **Aktuelle Speisepläne** – Zeigt die Speisepläne aller MLU Halle Mensen
- **Filterung** – Filterung nach Mensen, Tagen und Ernährungspräferenzen (vegetarisch, vegan); „Zutaten ausschließen“ blendet Gerichte mit gewählten Allergenen oder mit Schwein, Rind, Alkohol bzw. Gelatine aus (laut Kennzeichnung, `src/lib/exclusions.ts`)
- **Responsive Design** – Optimiert für Desktop, Tablet und Smartphone
- **Moderne UI** – Intuitive Benutzeroberfläche mit Tailwind CSS
- **Detaillierte Informationen** – Vollständige Angaben zu Gerichten, Zutaten und Preisen
- **Bewertungen** – Gerichte bewerten, aufgeschlüsselt nach Mensa und Ausgabe; Kommentare (Wortfilter, Meldefunktion) lassen sich liken
- **Mehrsprachig** – Oberfläche in 9 Sprachen (de, en, es, fr, it, tr, uk, ar, zh), siehe [`docs/i18n.md`](docs/i18n.md)
- **Schutz vor Missbrauch** – Rate-Limits für Bewertungen, Kommentare, Likes, Meldungen und Kontakt-/Feedbackformular (`src/server/rate-limit.ts`): je Nutzer, je IP nur das Zehnfache (im eduroam teilen sich viele eine IP)
- **Sortierung** – Gerichte je Mensa nach Preis oder Bewertung (im Filter-Dialog)
- **Favoriten** – Gerichte merken, auf dem Speiseplan markiert, mit nächstem Termin unter `/favoriten`
- **Benachrichtigungen** – Web-Push am Vorabend, wenn ein Favorit auf dem Plan steht (optional, VAPID-Schlüssel nötig)
- **Meine Daten** – `/meine-daten`: eigene Bewertungen mit Kommentar-Status, vergebene Likes, Export als JSON und „Alle meine Daten löschen“ (ohne Konto, am Cookie des Browsers)
- **Preisgruppe** – unter „Meine Daten“ wählbar (Student\*in, Mitarbeiter\*in, Besucher\*in); Speiseplan, Detailseite und Preis-Sortierung zeigen dann diese Preise (`src/lib/price-group.ts`, Cookie, per CSS ohne Flackern)
- **Teilen** – Gerichte über das Teilen-Menü des Geräts oder als Link
- **Offline** – Service Worker hält die Speisepläne der nächsten Tage vor
- **Persistente Einstellungen** – Speicherung von Filterpräferenzen im Browser
- **PWA** – Installierbar als Progressive Web App, funktioniert auch offline

## Tech Stack

- **[Astro 7](https://astro.build)** – Web-Framework: Seiten werden auf dem Server gerendert und gecacht, Server Islands für Statistiken, React nur für interaktive Dialoge (Migration von Next.js: [`docs/astro-migration-plan.md`](docs/astro-migration-plan.md))
- **[TypeScript](https://www.typescriptlang.org/)** – Typsichere Entwicklung
- **[React 19](https://react.dev/)** – für Filter-, Kalender- und Bewertungsdialog (erst bei Bedarf geladen)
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
├── server/                # Produktionsstart: Env-Prüfung, HTTP-Server, Komprimierung, Cron
├── src/
│   ├── actions/           # Astro Actions (Bewertungen, Feedback)
│   ├── components/        # Astro-Komponenten (nach Bereich: day, filter, meal, rating, …), React nur für Dialoge
│   │   └── ui/            # wiederverwendbare Bausteine (Design-System)
│   ├── layouts/
│   ├── middleware.ts      # Tages-Routen, Browser-Cache-Header
│   ├── pages/             # Routen (/, /day/[date], /meal/[mealId], /api/*, /img/*)
│   ├── server/            # nur Server: DB, Queries, Cache-Regeln, Sync, Bilder
│   │   ├── pipeline/      # Sync mit der meine-mensa.de API, Zuordnung der Gerichte (dish/)
│   │   └── images/        # Bildvarianten (WebP) aus dem Sync
│   ├── stores/            # nanostores (Filter, Dialog-Zustand)
│   └── lib/               # gemeinsame Hilfsfunktionen, DB-Schema
├── drizzle/               # Datenbank-Migrationen
├── scripts/               # Seed-Daten, Bild-Backfill, Messung, E2E-Smoke-Test
├── tests/                 # Tests außerhalb von src/
└── public/                # Statische Assets
```

## UI & Design-System

- **Tokens** (Farben, Radien, Schatten, Animationen) in `src/styles/globals.css`: warme Creme-Flächen, die Marken-Beere als Primärfarbe und verspielte Akzente (`sun`, `mint`, `sky`, `peach`, `rose`).
- **Schrift:** Fließtext in der Systemschrift, Überschriften und Preise in [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) (self-hosted, `astro.config.mjs`).
- **Bausteine** in `src/components/ui/`: Astro-Komponenten ohne JS (`button`, `badge`, `card`, `chip`, `field`, `tabs`/`tab-panel`, `stat`, `stars`, `meter`, `note`, `empty-state`, `icon-blob`, `prose`, `skeleton`) und die React-Primitives für Dialoge (shadcn/Radix). Button- und Feld-Stile kommen für beide aus `ui/variants.ts`.
- **CSS:** ein gemeinsames Stylesheet für alle Seiten (`globals.css` mit `meal.css` und `components.css`), keine `<style>`-Blöcke in Komponenten. Gerichtskarten nutzen kurze Klassen aus `meal.css` (die Karte steht ~90× auf einer Seite, das hält das HTML klein).
- **Kein React beim Laden:** Formulare (Kontakt, Feedback) sind natives HTML mit kleinem Script, alle React-Dialoge (Filter, Kalender, Bewerten, Cookie-Einstellungen) werden erst bei Bedarf geladen (`lib/load-on-intent.ts`, `components/on-demand.tsx`).
- **Bilder** sind nie per CSS ausgeblendet: Aus dem Cache stehen sie beim Seitenwechsel sofort da. Ein Skeleton erscheint nur, wenn ein Bild nach 300 ms noch lädt. View Transitions laufen nur zwischen Gerichtskarte und Detailseite.
- Speiseplan: Tagesauswahl und Mensa-Sprungmarken stehen in einer Toolbar, die ab `md` sticky ist (mit Markierung der sichtbaren Mensa); auf dem Handy sind die Mensa-Überschriften sticky.
- Dialoge (`ui/drawer.tsx`) sind auf dem Handy Drawer: Bottom-Sheets, die sich wegziehen lassen (Feder-Animation mit [motion](https://motion.dev), Schließen ab 30 % Weg oder 400 px/s), auf Radix Dialog aufgebaut (Fokusfalle, Escape, Screenreader). Ab `sm` zentriert. Animationen respektieren `prefers-reduced-motion`. Keine Emojis in Texten.

## Datensync (`src/server/pipeline`)

Der Sync gleicht den Speiseplan mit der API von [meine-mensa.de](https://meine-mensa.de) ab: API lesen, neue Gerichtstexte zuordnen (`dish/`, siehe [`docs/datenpipeline.md`](docs/datenpipeline.md)), Änderungen im Speicher planen (`plan.ts`), dann alles in einer Transaktion schreiben (`db.ts`). Danach erzeugt er fehlende Bildvarianten und invalidiert genau die gecachten Seiten, die sich geändert haben.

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
| `warm` | nur Seiten vorwärmen (nach dem Serverstart) |

`Content-Type: application/json` ist Pflicht, sonst blockt Astros CSRF-Schutz den POST (403).

**Schutz vor Datenverlust:** Gerichte, die die API nicht mehr liefert, entfernt der Sync nur an Tagen, für die die API überhaupt Einträge hat. Bewertungen bleiben dabei erhalten: Mensa und Tag stehen in der Bewertung selbst. Würde ein Sync mehr als die Hälfte der Ausgaben im Zeitraum entfernen, entfernt er nichts und meldet sich per Telegram. Nach Prüfung lässt sich die Löschung mit `&force=1` erzwingen.

## Build & Betrieb

### Production Build und Start

```bash
bun run build
bun run start        # migriert die DB, dann Server (Bun); bun run start:node für Node ≥ 22
```

**Start-Reihenfolge:** `bun run start` (und `start:node`) prüft zuerst die Umgebungsvariablen (`server/check-env.mjs`), migriert dann die Datenbank aus `DATABASE_URL` (`bun run db:migrate`, eingespielte Migrationen werden übersprungen) und startet danach den Server. Fehlt eine Variable, schlägt die Migration fehl oder ist die Datenbank nicht erreichbar, beendet sich der Prozess mit Exit-Code 1 (in Produktion ist die Seite dann offline, siehe „Deployment“). Der Build braucht weder Datenbank noch Umgebungsvariablen.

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
- **Komprimierung** (Brotli/gzip) für HTML, JS, CSS, JSON. Komprimierte Fassungen gecachter Seiten werden wiederverwendet. Ein Reverse Proxy davor muss nicht zusätzlich komprimieren.
- **Pre-Warm** direkt nach dem Start: `/` und `/day/<heute…+7>` werden gerendert, damit der erste Besucher nicht wartet.
- **Cron** (Europe/Berlin, wie bisher): `today` um 7:17, 10:17 und 17:17 (Mo–Fr), `week` um 2:17 (So–Do), `midnight` um 0:01, `notify` um 18:00 (So–Do, `POST /api/notify`: Push für Favoriten des nächsten Tages).
- `CRON_DISABLED=1` schaltet Cron und Pre-Warm ab, z. B. für eine zweite Instanz.
- Beendet sich sauber bei `SIGTERM`/`SIGINT`.

### Caching

- **Route Cache:** Gerenderte Seiten und Server Islands liegen im Speicher des Server-Prozesses (Astro Route Cache).
  - Ein Treffer kostet keine DB-Abfrage.
  - Regeln und Laufzeiten: `src/server/cache-policy.ts`. Alles „heute“-Abhängige läuft um Mitternacht ab.
  - Invalidiert wird gezielt nach dem Sync und bei Bewertungen.
  - Nach einem Neustart ist der Cache leer, der Pre-Warm füllt ihn wieder.
- **Browser:** Der Browser fragt HTML immer neu an (`max-age=0, must-revalidate`). Assets unter `/_astro/` und Bilder unter `/img/` sind `immutable`.

### Bilder

Gerichtsbilder werden beim Sync einmal von meine-mensa.de (`IMAGE_SOURCE_URL`) geladen und als WebP (240 und 800 px; kein AVIF, das blockiert der iOS-Blockierungsmodus) in `IMAGE_DIR` abgelegt (Default `./data/img`, in Produktion ein persistentes Volume). Ausgeliefert werden sie unter `/img/…` mit einjährigem Browser-Cache. Solange es für ein Bild keine Varianten gibt, zeigt die Seite das Original.

Der Sync deckt heute bis +7 Tage ab. Für ältere Gerichte (z. B. nach dem Umzug oder dem Verlust des Volumes) einmalig vor dem Serverstart:

```bash
IMAGE_SOURCE_URL=… IMAGE_DIR=/data/img bun scripts/images/backfill.ts   # optional: --since 2026-01-01
```

Im Container (Produktion) sind alle Variablen schon gesetzt: in Dokploy im Terminal des Containers `bun scripts/images/backfill.ts` ausführen, oder auf dem Server `docker exec -it speisly-<version> bun scripts/images/backfill.ts` (Containername `speisly-<IMAGE_TAG>`, `docker ps` zeigt ihn).

### Umgebungsvariablen

Vorlage: `.env.example`, vollständige Liste mit Regeln: `env-schema.mjs`. Bun lädt `.env` automatisch, `start:node` ebenfalls (`--env-file-if-exists`).

**Alles wird erst zur Laufzeit gelesen, nichts beim Build.** Ein Build (bzw. ein Image) läuft so unverändert in Produktion und Preview, der Build selbst braucht keine Umgebungsvariablen. `server/index.mjs` prüft beim Start alle Werte: Fehlt eine Pflichtangabe oder ist sie ungültig, beendet sich der Server mit Exit-Code 1 und nennt die betroffenen Variablen (nie ihre Werte). Optionale Dienste sind ohne ihre Werte abgeschaltet, die App läuft trotzdem.

| Variable | Pflicht | Bedeutung |
|---|---|---|
| `SITE_URL` | ja | Öffentliche Basis-URL (`http(s)://…`), z. B. die der Produktion oder des Previews. Daraus entstehen absolute URLs (OpenGraph), OIDC-Redirects (`<SITE_URL>/admin/callback`, Post-Logout `<SITE_URL>/`), die Origin-Prüfung und die Domain, auf der Umami zählt |
| `DATABASE_URL` | ja | PostgreSQL |
| `MEINE_MENSA_API_URL` | ja | Basis-URL der Speiseplan-API (meine-mensa.de), privat |
| `IMAGE_SOURCE_URL` | ja | Nur Bilder unter dieser URL lädt der Sync (Origin + Pfad-Präfix der Mediathek, `https://…/mediathek/`) |
| `ALLERGEN_INFO_URL` | ja | Link „Inhaltsstoffe und Allergene“ auf der Detailseite |
| `JWT_SECRET`, `JWT_ALGORITHM` | ja (Algorithmus: Default `HS256`) | Signatur des Nutzer-Cookies |
| `IP_HASH_SECRET` | ja | Schlüssel für die IP-Hashes (HMAC-SHA-256, Rate-Limit und Missbrauchserkennung), `openssl rand -base64 32`. Nicht wechseln, sonst sind neue und alte Hashes nicht vergleichbar |
| `LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_EMAIL` | nein (vorerst) | Verantwortlicher in der Datenschutzerklärung (Art. 13 DSGVO). Anschrift in einer Zeile, Teile mit Komma. Ohne Name und Anschrift nennt `/datenschutz` nur das Kontaktformular |
| `IMAGE_DIR` | nein (Default `./data/img`) | Bildvarianten, in Produktion ein persistentes Volume |
| `ASTRO_KEY` | empfohlen, **die einzige Angabe beim Build** | Schlüssel für Server-Island-Props (`bunx astro create-key`). Ohne ihn erzeugt jeder Build einen neuen; offene Tabs können nach einem Deploy die Angebotshistorie dann nicht nachladen |
| `HOST`, `PORT` | nein | Default `0.0.0.0:4321` |
| `OIDC_ISSUER`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `ADMIN_GROUP` | nein | Login für `/admin`; ohne Issuer, Client-ID und Secret ist der Admin-Bereich aus. Damit man angemeldet bleibt, muss der Client Refresh-Tokens bekommen (Scope `offline_access`, Grant `refresh_token`); sonst gilt die Session 8 h |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | nein | Fehler- und Kontaktnachrichten per Telegram |
| `AI_API_URL`, `AI_API_TOKEN`, `AI_MODEL` | nein (Modell: Default `mistralai/Mistral-Small-4-119B-2603`) | KI für die Zuordnung neuer Gerichtsnamen im Graubereich (OpenAI-kompatibel, strukturierte Antwort per `json_schema`; gesendet werden nur Gerichtsnamen). Ohne URL und Token aus. Probeaufruf im Admin (Übersicht, Karte „Umgebung“) |
| `AI_TRANSLATE_MODEL` | nein (Default `google/gemma-4-31B-it`) | Modell für die Übersetzung der Gerichtsnamen in die Sprachen der Oberfläche (gleicher Zugang). Bestand per `bun --env-file=.env scripts/translate-dishes.ts` (ohne Angabe nur 5 Texte zum Ansehen, `--all` für alles), danach übersetzt der Sync neue Texte ([docs/gerichte-uebersetzen.md](docs/gerichte-uebersetzen.md)). Ohne `AI_API_URL` keine Übersetzung, die Seiten zeigen dann den deutschen Text |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | nein | Web-Push für Favoriten und Admin-Meldungen (`bunx web-push generate-vapid-keys`); ohne Schlüssel ist der Bereich „Benachrichtigungen“ ausgeblendet. `VAPID_SUBJECT`: `mailto:` oder `https:`, Default `SITE_URL`. Ungültige Angaben schalten Push ab (Log: `[push] VAPID ungültig`) |
| `UMAMI_SCRIPT_URL`, `UMAMI_WEBSITE_ID` | nein | Analytics (Umami), nur im Production-Build; ohne beide Werte kein Tracking. Gezählt wird nur auf dem Host von `SITE_URL` |
| `CRON_DISABLED` | nein | `1` = kein Cron, kein Pre-Warm |
| `IMAGE_TAG` | nein (Default `latest`) | Tag des Images in `docker-compose.yml`, auch im Containernamen (`speisly-<IMAGE_TAG>`). In Produktion setzt ihn CI bei jedem Deploy auf die Release-Version (siehe „Releases“) |

`API_BEARER_TOKEN` (Schutz für `/api/sync` und `/api/notify`) wird nicht gesetzt: Der Server erzeugt bei jedem Start ein zufälliges Token und schreibt es ins Log (`[server] API_BEARER_TOKEN=…`). Cron und Start-Sync nutzen es intern, für manuelle Aufrufe kopiert man es aus dem Log. Unter `astro dev` gibt es keins, beide Endpunkte antworten dort mit 401.

### Deployment (GitHub Actions + Dokploy)

**Ablauf:** Ein PR bekommt Lint und Typecheck (`.github/workflows/ci.yml`). Ein Push auf `main` läuft dieselben Checks, baut dann das Image (linux/amd64) und pusht es nach GHCR (`ghcr.io/wendelino/speisly`, Tags `sha-<commit>` und `edge`). **Deployt wird nur ein Release** (siehe „Releases“): Dann bekommt das Image zusätzlich `<version>` (z. B. `0.4.0`), `<major>.<minor>` und `latest`, und CI deployt es über die Dokploy-API mit festem Tag. Auf dem Server wird nichts gebaut.

**Festes Tag statt `latest`:** Vor dem Deploy setzt `scripts/ci/dokploy-deploy.sh` in der Environment des Dienstes `IMAGE_TAG=<version>` (die übrigen Zeilen bleiben unverändert) und wartet danach, bis `<SITE_URL>/api/health` genau diese Version meldet. Läuft noch die alte Version (Image nicht gezogen, Start gescheitert), wird der CI-Lauf rot, statt still Erfolg zu melden. `latest` zeigt immer auf das letzte Release, Produktion nutzt es aber nicht.

**Update:** Dokploy betreibt `docker-compose.yml` als normalen Compose-Dienst (`docker compose up`). `pull_policy: always` sorgt dafür, dass jeder Deploy das Image neu aus GHCR zieht; ohne die Zeile bliebe ein lokal schon vorhandener Tag auf dem Stand des ersten Pulls. Der alte Container wird ersetzt, bis der neue migriert hat und läuft, ist die Seite kurz nicht erreichbar. Startet die neue Version nicht (fehlende Variable, Migration, Absturz), bleibt die Seite offline, bis der Fehler behoben ist oder der Rollback-Workflow eine ältere Version deployt. Ursache steht im Log des Containers (`docker logs speisly-<version>`).

**Rollback von Hand:** Actions → „Rollback“ → Run workflow mit einem vorhandenen Image-Tag, einer Version (`0.3.1`) oder einem Commit (`sha-82c8fa3`). Der Workflow prüft, dass es das Image gibt, setzt `IMAGE_TAG` und deployt; bei einer Version prüft er danach die Live-Version. `latest` bleibt unverändert, das nächste Release deployt wieder den neuesten Stand. Migrationen werden dabei nicht zurückgedreht, ein Rollback über eine Migration hinweg funktioniert also nur, solange die alte Version mit dem neuen Schema zurechtkommt.

#### Einmalige Einrichtung

1. **GitHub-Secrets** (Settings → Secrets and variables → Actions):
   - `ASTRO_KEY`: `bunx astro create-key`. Der einzige Wert, den der Build liest; den bisherigen Wert übernehmen, damit offene Tabs nach dem Umstieg weiter funktionieren.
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
4. **Bilder übernehmen:** Das Volume heißt `speisly-images`. Entweder die Dateien des bisherigen Volumes hineinkopieren oder nach dem ersten Deploy den Backfill im Container laufen lassen (siehe „Bilder“). Bis dahin zeigen die Seiten die Originalbilder.
5. **Umstellen:** Den Compose-Dienst deployen, prüfen (`curl -sI "$SITE_URL/" -H 'Accept-Encoding: br'` zeigt `content-encoding: br`, nach dem zweiten Aufruf `x-astro-cache: HIT`), dann die Domain von der alten Application nehmen und die Application stoppen. Nicht beide gleichzeitig laufen lassen, sonst laufen Cron-Syncs und Pushes doppelt (oder in einer der beiden `CRON_DISABLED=1` setzen).

### Releases

Versionen folgen [SemVer](https://semver.org) und entstehen mit [release-please](https://github.com/googleapis/release-please) aus den Commit-Nachrichten ([Conventional Commits](https://www.conventionalcommits.org/de/)):

1. Jeder Push auf `main` aktualisiert einen offenen PR „chore(main): release x.y.z“. Er erhöht die Version in `package.json` und ergänzt `CHANGELOG.md`: `feat:` → Minor, `fix:`/`perf:` → Patch, `feat!:` bzw. `BREAKING CHANGE:` → Major (vor 1.0: Minor). `docs:`, `build:`, `chore:` usw. lösen allein kein Release aus.
2. **Release = diesen PR mergen.** Danach legt CI den Tag `v<version>` und ein GitHub Release mit den Änderungen an, baut das Image mit den Versions-Tags und deployt es (siehe „Deployment“).
3. Die Version steht in der Fußzeile (Link auf das Release), in `/api/health` (`version`) und als `data-release` bei Umami.

Version von Hand vorgeben (z. B. für 1.0.0): leeren Commit mit `Release-As: 1.0.0` in der Nachricht auf `main` pushen. Konfiguration: `release-please-config.json`, aktuelle Version: `.release-please-manifest.json`. Den Release-PR legt der `GITHUB_TOKEN` an, deshalb laufen darauf keine CI-Checks; geprüft wird nach dem Merge auf `main`, vor dem Image-Build.

Gegen eine Staging-Instanz mit Seed-Daten (Token aus deren Log): `API_BEARER_TOKEN=… bun scripts/e2e/smoke.ts --base https://staging…`. Der Test schreibt Testdaten, also **nicht gegen Produktion** laufen lassen. Der Umstieg von der früheren Next-Version ist in [`migrate-to-astro.md`](migrate-to-astro.md) beschrieben.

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
- `bun run start` – Migriert die Datenbank und startet den Production Server (Bun; `start:node` für Node); bricht ab, wenn die Migration fehlschlägt
- `bun run check` – Typecheck (`astro check`)
- `bun run test` – Tests (Integrationstests brauchen `DATABASE_URL` + Seed-Daten)
- `bun scripts/e2e/smoke.ts` – End-to-End-Smoke-Test gegen einen laufenden Server
- `bun scripts/perf/measure.ts` – Performance-Messung (siehe `docs/perf-baseline.md`)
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
