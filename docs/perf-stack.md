# Tech-Stack-Prüfung: Performance (Roadmap 1c)

Messung des Produktions-Images aus 1b aus Nutzersicht (mobil, gedrosselt) und auf dem Server, mit Vergleich zu Alternativen. Vorgabe: keine zusätzlichen Dienste (ein Container + Postgres), Wechsel nur bei deutlich messbarem Gewinn.

**Ergebnis:** Der Stack bleibt, wie er ist. Der Server braucht für eine gecachte Seite ~3 ms, ein ungecachter Render 25–45 ms. Beim Nutzer kommt davon nichts an, die Zeit geht auf der Funkstrecke verloren (Round-Trips, Bandbreite). Kein anderes Framework, keine andere Runtime und kein anderer Cache kann daran etwas ändern. Geändert wurde nur die Bildpriorität auf den Speiseplänen (unten, B1). Das Vorladen der Dialoge bleibt (B2).

Rohdaten: `docs/perf/1c-*.json`

## Aufbau

| | |
|---|---|
| Datum | 29.11.2026 |
| Image | `Dockerfile` aus 1b, lokal gebaut (linux/amd64), Container auf **2 CPU-Kerne** begrenzt (Annahme für den VPS) |
| Rechner | Intel i9-9880H, Docker Desktop (16 Kerne, 7,7 GB für die VM) |
| DB | PostgreSQL 16 mit `pg_stat_statements`, Seed `scripts/dev/seed.ts` (wie Baseline und Migration). Zusätzlich haben 1 313 von 1 500 Gerichten echte Bilder: 77 Originale von den öffentlichen Seiten (Mediathek), Varianten per `scripts/images/backfill.ts`. Die Migrationsmessung (`final-astro.json`) lief noch ganz ohne Bilder. |
| Leitung | Browser → **Toxiproxy** (Latenz, Bandbreite) → **Caddy** (TLS, HTTP/2, reicht durch wie Traefik) → App, siehe `scripts/perf/stack/` |
| Browser | Chrome for Testing 156, 390×844 @3x, Touch, **CPU 4× gedrosselt** (CDP); Umami blockiert |
| Profile | **4G langsam:** RTT 150 ms, 1,6 Mbit/s runter, 0,75 Mbit/s hoch (entspricht Lighthouse mobil) · **4G gut:** RTT 60 ms, 9 / 1,5 Mbit/s |
| Werte | Median aus 3 Läufen (A/B: 5 Läufe) |

Die Drossel sitzt bewusst auf der Leitung und nicht im Tab: So gilt sie auch für TCP- und TLS-Handshakes und für alles, was der Service Worker holt.

Zwei Fallen, an denen der erste Messlauf gescheitert ist (im Skript dokumentiert):
- Mit `context.route()` schaltet Playwright den HTTP-Cache ab. Externe Requests blockiert das Skript deshalb per CDP (`Network.setBlockedURLs`).
- Bei einem Zertifikatsfehler legt Chrome nichts im HTTP-Cache ab, auch wenn der Fehler ignoriert wird. Das lokale Caddy-Zertifikat wird deshalb per SPKI-Hash vertraut (`--spki`).

Ohne diese beiden Korrekturen sieht jeder wiederkehrende Besuch aus wie ein Erstaufruf.

### Szenarien

| Szenario | Bedeutung |
|---|---|
| **kalt** | neuer Browser, leerer Cache, kein Service Worker: Erstaufruf |
| **wieder** | dieselbe Seite noch einmal (HTTP-Cache warm) |
| **weiter** | andere Seite desselben Typs, z. B. nächster Tag: neues HTML und neue Bilder, CSS/JS/Font aus dem Cache. Entspricht einem Seitenwechsel. |
| **SW wieder / SW weiter** | wie oben, aber die Seite wird vom Service Worker kontrolliert, nachdem sein „warm“ gelaufen ist |

Seiten: `/` (Sonntag, also keine Gerichte, nur Rahmen), `/day/<morgen>` (6 Mensen, 90 Gerichte), `/day/<vor 30 Tagen>`, `/meal/<id>?mmid=…`, `/datenschutz`.

## Nutzersicht: mobil

### 4G langsam (RTT 150 ms, 1,6 Mbit/s, CPU 4×)

`docs/perf/1c-mobile-4g-slow.json`, Stand vor B1

| Seite | Szenario | TTFB | FCP | **LCP** | load | aus dem Netz | übertragen |
|---|---|---|---|---|---|---|---|
| `/` | kalt | 400 ms | 1 040 ms | **1 040 ms** | 1 368 ms | 32 Requests | 277 KB |
| | wieder | 157 ms | 416 ms | **416 ms** | 423 ms | 1 (HTML, 304) | 0 KB |
| | SW wieder | 159 ms | 444 ms | 444 ms | 454 ms | 0 | – |
| Tag (morgen) | kalt | 374 ms | 1 368 ms | **1 396 ms** | 1 889 ms | 56 | 420 KB |
| | wieder | 156 ms | 484 ms | **484 ms** | 977 ms | 1 (304) | 0 KB |
| | weiter | 178 ms | 484 ms | **676 ms** | 1 030 ms | 15 | 89 KB |
| | SW wieder | 160 ms | 472 ms | 472 ms | 991 ms | 0 | – |
| | SW weiter | 160 ms | 484 ms | 660 ms | 1 060 ms | 0 | – |
| Tag (vergangen) | kalt | 353 ms | 1 384 ms | **1 408 ms** | 1 820 ms | 48 | 373 KB |
| | weiter | 177 ms | 480 ms | **480 ms** | 1 069 ms | 17 | 109 KB |
| Gericht | kalt | 374 ms | 1 008 ms | **1 036 ms** | 1 338 ms | 32 | 261 KB |
| | weiter | 178 ms | 416 ms | **416 ms** | 432 ms | 2 | 8 KB |
| `/datenschutz` | kalt | 373 ms | 1 068 ms | **1 068 ms** | 1 233 ms | 24 | 218 KB |
| | weiter | 157 ms | 376 ms | **404 ms** | 580 ms | 3 | 9 KB |

CLS war in allen Läufen 0. LCP-Element: auf Tagesseiten das erste Gerichtsbild (240 px WebP), auf der Detailseite das große Bild (800 px), sonst Text.

### 4G gut (RTT 60 ms, 9 Mbit/s, CPU 4×)

`docs/perf/1c-mobile-4g-good.json`

| Seite | LCP kalt | LCP wieder | LCP weiter | übertragen kalt |
|---|---|---|---|---|
| `/` | 464 ms | 316 ms | 392 ms | 277 KB |
| Tag (morgen) | 804 ms | 392 ms | 388 ms | 420 KB |
| Tag (vergangen) | 832 ms | 364 ms | 376 ms | 373 KB |
| Gericht | 456 ms | 280 ms | 296 ms | 261 KB |
| `/datenschutz` | 504 ms | 320 ms | 288 ms | 218 KB |

### Was die Zahlen sagen

- **Erstaufruf:** 1,0–1,4 s LCP selbst bei langsamem 4G, deutlich unter der Google-Grenze von 2,5 s.
  - **TTFB:** Davon sind ~370 ms TTFB. Das sind fast nur Round-Trips (TCP + TLS + Request = 2–3 × 150 ms). Der Server selbst braucht ~3 ms (unten).
  - **Echte Erstaufrufe:** Dazu kommt noch ein DNS-Lookup.
- **Wiederkehrende Besuche:**
  - **Gleiche Seite:** LCP ~0,4–0,5 s. Übertragen wird nur ein 304 auf das HTML. Hashed Assets sind `immutable`, Icons einen Tag frisch.
  - **Seitenwechsel:** 0,4–0,7 s. Neu geladen werden nur HTML (~17–19 KB) und Bilder, die noch nicht im Cache sind.
- **Service Worker:**
  - **Geschwindigkeit:** Er bringt keinen messbaren Vorteil gegenüber dem HTTP-Cache. Seiten holt er network-first, also mit genau einem Round-Trip wie der Browser selbst. Assets und Bilder kommen bei beiden aus einem Cache.
  - **Nutzen:** Er ist für Offline und für schlechtes Netz gedacht (Timeout 4 s, dann die Fassung von heute), und dafür funktioniert er.
- **Größter Posten beim Erstaufruf:** ~200 KB JavaScript, die im Leerlauf geladen werden (unten, B2). Sie liegen hinter dem LCP und verschieben ihn nicht. Sie machen aber die Hälfte bis drei Viertel der übertragenen Daten aus.

## Server

`docs/perf/1c-image-seed.json` (`scripts/perf/measure.ts`, direkt gegen den Container, 10 parallele Verbindungen)

| Seite | TTFB p50 | TTFB p95 | Req/s | HTML roh | DB-Queries pro Request | DB-Queries pro Seitenaufruf |
|---|---|---|---|---|---|---|
| `/` | 3.0 ms | 5.3 ms | 3 339 | 38 KB¹ | 0 | 3² |
| `/day/<morgen>` | 4.2 ms | 9.2 ms | 2 032 | 154 KB | 0 | 0 |
| `/day/<vor 30 Tagen>` | 4.2 ms | 9.2 ms | 2 020 | 154 KB | 0 | 0 |
| `/meal/<id>?mmid=…` | 2.6 ms | 6.0 ms | 3 039 | 34 KB | 0 | 1 |
| `/datenschutz` | 2.6 ms | 5.9 ms | 3 060 | 30 KB | 0 | 0 |

¹ Sonntag: keine Gerichte.
² Folge-Requests des Browsers beim ersten Aufruf nach dem Neustart, danach aus dem Cache.

Gegenüber der Migrationsmessung sind Latenz und Durchsatz besser (2 statt 1 Kern, anderer Rechner). Es gibt keine Regression am Server.

### Route Cache nach einem Deploy

Der Route Cache liegt im Prozess und ist nach jedem Start leer. Gemessen direkt nach dem Neustart, ohne Pre-Warm (`CRON_DISABLED=1`):

| Seite | 1. Aufruf (MISS) | danach (HIT) |
|---|---|---|
| `/` (erster Request überhaupt) | 261 ms | 2.9 ms |
| `/day/<morgen>` | 43 ms | 3.8 ms |
| `/day/<übermorgen>` | 33 ms | 3.4 ms |
| `/day/<vor 30 Tagen>` | 25 ms | 3.5 ms |
| `/meal/…` (erster Aufruf dieser Route) | 142 ms | 3.0 ms |
| `/datenschutz` | 10 ms | 2.7 ms |

- **Kosten eines leeren Caches:** Nur der allererste Request nach dem Start kostet ~¼ s, weil Module geladen werden und die DB-Verbindung aufgebaut wird. Jede weitere Seite kostet beim ersten Aufruf 10–45 ms und ist danach ein HIT. Das ist weniger als ein Funk-Round-Trip.
- **Pre-Warm:** In Produktion wärmt der Start-Sync die neun wichtigsten Seiten vor, sobald der Sync fertig ist. Bis dahin zahlen die ersten Besucher je Seite einmal diese paar Millisekunden.
- **Fazit:** Ein gemeinsamer Cache (Redis o. Ä.) wäre ein zusätzlicher Dienst und brächte nichts Messbares.

### Produktion (speisly.de, nur Header und Caching)

Von dieser Messmaschine aus liegt die RTT zum Server bei ~290 ms (Messrechner weit entfernt). Absolute Zeiten von hier sagen deshalb nichts über die Nutzer in Sachsen-Anhalt. Geprüft wurde:

- **Server-Antwortzeit:** Über eine bestehende Verbindung ist die TTFB von `/` gleich einer RTT. Der Server antwortet also praktisch sofort (`x-astro-cache: HIT`).
- **Protokoll und Komprimierung:** HTTP/2, HTTP/3 angeboten (`alt-svc: h3`). Brotli für HTML, CSS und JS kommt aus der App (`server/compress.mjs`), Traefik reicht nur durch.
- **Caching:** `/_astro/*` und `/img/*` sind `max-age=31536000, immutable`. HTML ist `max-age=0, must-revalidate` mit ETag, und `If-None-Match` liefert 304. Icons und Manifest sind einen Tag frisch.
- **Größen:** Tagesseite 101 KB roh, 17 KB gzip. Font 41 KB (eine variable woff2, preload, `font-display: swap`). Kartenbilder ~5 KB (WebP, 240 px).

### Lighthouse (mobil, simuliert)

| Seite | Score | FCP | LCP | TBT |
|---|---|---|---|---|
| `/` | 93 | 1.3 s | 3.0 s | 55 ms³ |
| `/day/<morgen>` | 93 | 1.9 s | 3.0 s | 64 ms |
| `/day/<vor 30 Tagen>` | 92 | 1.9 s | 3.1 s | 104 ms |
| `/meal/…` | 95 | 1.7 s | 2.7 s | 41 ms |
| `/datenschutz` | 96 | 1.6 s | 2.6 s | 59 ms |

³ Im ersten Lauf direkt nach dem Containerstart waren es 6,5 s TBT (Score 62). Das ließ sich in zwei Wiederholungen nicht reproduzieren (55 und 59 ms) und ist hier nicht berücksichtigt.

- **Unterschied zur Migration:** Bei der Migration standen hier überall 100 und ~1,4 s LCP. Der Unterschied liegt vor allem an den Bildern: Die Schlussmessung der Migration lief ohne Bilder, jetzt ist das LCP-Element ein Bild.
- **Simulation gegen echte Drossel:** Lighthouse rechnet mit „Lantern“ hoch und ist dabei deutlich pessimistischer als die echte Drossel auf der Leitung mit denselben Parametern (1,0–1,4 s). Aussagekräftig sind die Messungen oben.

## Änderung B1: Bildpriorität nur ganz oben

Auf den Tagesseiten bekamen die ersten **drei Bilder jeder Mensa** `loading="eager"` und `fetchpriority="high"`. Auf speisly.de waren das am 30.11. 21 Bilder mit hoher Priorität, bei 6 Mensen im Seed 18. Die meisten liegen weit unter dem sichtbaren Bereich und konkurrieren mit CSS, Font und dem eigentlichen LCP-Bild. Jetzt bekommen nur die ersten drei Bilder der obersten Mensa diesen Vorrang (`src/components/meal/meal-list.astro`), alle anderen laden lazy.

A/B, 4G langsam, 5 Läufe (`docs/perf/1c-ab-perf.json` gegen `1c-ab-perf-b1.json`):

| Seite | LCP kalt | übertragen kalt | übertragen weiter |
|---|---|---|---|
| `/day/<morgen>` | 1 416 → **1 348 ms** | 420 → **364 KB** | 89 → **77 KB** |
| `/day/<vor 30 Tagen>` | 1 440 → **1 380 ms** | 373 → **338 KB** | 109 → **68 KB** |

Der Gewinn ist klein, aber kostenlos. Eine Einschränkung: Hat jemand die oberste Mensa per Filter ausgeblendet, laden die sichtbaren Bilder lazy. Sie liegen dann im Viewport und kommen trotzdem sofort, nur ohne Vorrang. Das Ergebnis ist dasselbe wie vor der Änderung für alle Mensen ab der zweiten.

## B2: Dialoge im Leerlauf vorladen (bleibt)

Seit `b2e4226` laden die Seiten nach dem `load`-Event im Leerlauf den Filter- und den Kalenderdialog und rendern sie geschlossen vor, ebenso `motion` für die Wischgeste. Bewertungs- und Cookie-Dialog laden auf den Seiten, die sie haben, ebenfalls im Leerlauf. Damit öffnet sich ein Dialog beim ersten Antippen ohne Wartezeit.

Das kostet auf jedem Erstaufruf **~200 KB JavaScript (gzip)**. Die größten Dateien sind `client` (React, 58 KB), `animate` (motion, 47 KB), `drawer` (33 KB), `filter-dialog.mount` (23 KB), `es` (19 KB), `calendar-dialog.mount` (18 KB) und `format` (5 KB). Vor dem Vorladen waren es 4,5 KB.

A/B-Messung mit Bildfix: einmal mit, einmal ohne Vorladen im Leerlauf (`1c-ab-perf-b1.json` gegen `1c-ab-perf-b2.json`):

| Seite | LCP kalt | übertragen kalt |
|---|---|---|
| `/` | 1 016 → 1 008 ms | 277 → **79 KB** |
| `/day/<morgen>` | 1 348 → 1 356 ms | 364 → **166 KB** |
| `/day/<vor 30 Tagen>` | 1 380 → 1 364 ms | 338 → **140 KB** |

- **Schnelligkeit:** Auf LCP und Ladezeit hat das Vorladen keinen Einfluss, es läuft erst nach dem Seitenaufbau.
- **Daten:** Es verdoppelt bis vervierfacht das Datenvolumen eines Erstaufrufs. Bei späteren Besuchen kommt es aus dem Cache, bis zum nächsten Deploy, denn neue Hashes heißen neue Dateien.
- **CPU:** Gedrosselt kostet es kaum Main-Thread-Zeit (TBT bleibt unter ~100 ms).

**Entscheidung (29.11.2026):** Es bleibt beim Vorladen, sofort öffnende Dialoge gehen vor. Erwogene Mittelwege, nicht umgesetzt:
1. **Nur bei Absicht laden:** `pointerenter`/`touchstart`/`focus` gibt es schon. Der erste Dialog öffnet sich dann nach dem Download, bei 4G langsam ~0,5–1 s.
2. **Vorladen nur, wenn nichts dagegen spricht:** Kein `navigator.connection.saveData` und kein `effectiveType` von 2G/3G, sonst wie 1.
3. **Lassen, wie es ist:** Datenvolumen gegen sofort öffnende Dialoge.

## Vergleich mit Alternativen

| Alternative | Erwarteter Gewinn | Bewertung |
|---|---|---|
| Andere Runtime (Node statt Bun) | Server-Zeit bei HIT 3 ms von ≥ 1 000 ms LCP: < 1 % | kein Wechsel |
| Anderes Framework (z. B. statisches HTML, anderes SSR) | wie oben. Das JS ohne Vorladen liegt bei 4,5 KB, das HTML bei 17–19 KB gzip. Es gibt nichts Nennenswertes einzusparen, was nicht schon B2 ist. | kein Wechsel |
| Prerendering beim Build | verboten (1a: alles zur Laufzeit) und nicht schneller als ein Cache-HIT | entfällt |
| Gemeinsamer Cache (Redis) | MISS kostet 10–45 ms einmal pro Seite und Deploy | zusätzlicher Dienst, entfällt |
| CDN | spart die RTT zum Edge. Für Nutzer in Mitteldeutschland zu netcup (Nürnberg) sind das wenige ms | zusätzlicher Dienst, entfällt |
| Komprimierung in Traefik statt in der App | keiner. Die App komprimiert Brotli q5 und hält das Ergebnis im LRU (~0,3 ms pro HIT). | bleibt |
| Brotli q11 beim Build für Assets | CSS 12,5 KB → geschätzt ~1–2 KB weniger, einmalig pro Deploy | nicht lohnend |
| CSS inline ins HTML | spart beim Erstaufruf einen Round-Trip vor dem ersten Rendern (~150 ms bei 4G langsam), kostet ~12 KB auf jedem HTML, auch bei 304-fähigen Seitenwechseln | nicht umgesetzt. Möglicher späterer Versuch, wenn Erstaufrufe wichtiger werden als Seitenwechsel. |
| Service Worker: Seiten stale-while-revalidate statt network-first | spart bei wiederkehrenden Besuchen ~1 RTT (150 ms bei 4G langsam), zeigt aber kurz einen veralteten Plan (Preise, Ausverkauft) | nicht umgesetzt, aktuelle Daten sind wichtiger |
| 103 Early Hints | hilft nur bei langer Server-Denkzeit, die hier ~3 ms ist | entfällt |

Nebenbei: Das Image ist 593 MB groß. Das betrifft nur die Pull-Zeit beim Deploy, nicht die Nutzer.

## Messung wiederholen

```bash
# Postgres (pg_stat_statements) und Netz
docker network create perfnet
docker run -d --name perf-pg --network perfnet -p 55432:5432 -e POSTGRES_PASSWORD=perf \
  -e POSTGRES_DB=speisly postgres:16 \
  -c shared_preload_libraries=pg_stat_statements -c pg_stat_statements.track=all
docker exec perf-pg psql -U postgres -d speisly -c "create extension pg_stat_statements"
export DATABASE_URL=postgres://postgres:perf@localhost:55432/speisly
bun db:migrate && bun scripts/dev/seed.ts
# optional echte Bilder: meal.img_path auf Mediathek-URLs setzen, dann im
# Container `bun scripts/images/backfill.ts`

# Image und Messaufbau. .env.perf (nicht im Repo): SITE_URL=https://localhost:8443,
# JWT_SECRET, MEINE_MENSA_API_URL, IMAGE_SOURCE_URL, ALLERGEN_INFO_URL
docker build --secret id=astro_key,env=ASTRO_KEY -t speisly:perf .
docker compose -f scripts/perf/stack/docker-compose.yml up -d
curl -XPOST localhost:8474/proxies -d '{"name":"app","listen":"0.0.0.0:8443","upstream":"caddy:9443"}'
# Drossel 4G langsam: je Richtung 75 ms, 200 KB/s runter, 94 KB/s hoch
for t in '"lat-down","type":"latency","stream":"downstream","attributes":{"latency":75}' \
         '"lat-up","type":"latency","stream":"upstream","attributes":{"latency":75}' \
         '"bw-down","type":"bandwidth","stream":"downstream","attributes":{"rate":200}' \
         '"bw-up","type":"bandwidth","stream":"upstream","attributes":{"rate":94}'; do
  curl -XPOST localhost:8474/proxies/app/toxics -d "{\"name\":$t}"; done

# SPKI-Hashes der Caddy-Zertifikatskette (Leaf + Intermediate), kommagetrennt
openssl s_client -connect localhost:9443 -servername localhost -showcerts </dev/null \
  | awk '/BEGIN CERT/{n++; f="/tmp/cert" n ".pem"} n{print > f}'
for f in /tmp/cert1.pem /tmp/cert2.pem; do openssl x509 -in $f -pubkey -noout \
  | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64; done

# Messen
bun scripts/perf/mobile.ts --base https://localhost:8443 --spki "<hash1>,<hash2>" \
  --chromium "<Pfad zu Chrome>" --runs 3 --out docs/perf/<name>.json
env -u BUN_OPTIONS bun scripts/perf/measure.ts --base http://localhost:4321 \
  --chromium "<Pfad zu Chrome>" --lighthouse --out docs/perf/<name>-server.json
```
