# Roadmap

Geplante Änderungen in dieser Reihenfolge. Jeder Schritt bekommt einen eigenen Branch und einen eigenen PR.

## 1a – Konfiguration nur über Umgebungsvariablen

- [x] Hartcodierte URLs/Domains raus: Umami (Script-URL, Website-ID, `data-domains`), OIDC-Issuer, Bildquelle (`IMAGE_SOURCE_URL`), Allergen-Link (`ALLERGEN_INFO_URL`)
- [x] Alles wird zur Laufzeit gelesen, nichts beim Build (ein Image für Produktion und Preview): kein `site`/`SITE_URL` beim Build, keine `PUBLIC_*`-Werte im Bundle, kein Prerendering von HTML-Seiten (stattdessen Route Cache)
- [x] Gemeinsames Schema `env-schema.mjs`; `server/index.mjs` prüft beim Start, fehlende Pflichtwerte = Exit-Code 1
- [x] Optionale Dienste (Umami, Telegram, Web-Push, Admin-Login) ohne Werte abgeschaltet, App läuft trotzdem
- [x] README und `.env.example` nur mit Platzhaltern
- Nicht angefasst: Scripts (`scripts/perf`, `scripts/e2e`) und Testfixtures
- Einzige Build-Angabe: `ASTRO_KEY` (Astro baut den Schlüssel für Server-Island-Props fest in den Build ein)

## 1b – Image in GitHub Actions bauen, Deploy per Docker Compose

- [x] `Dockerfile` (Multi-Stage, Bun, Layer-Cache für `bun.lock`, Nicht-Root-Nutzer, Healthcheck `/api/health`, Start = Env-Prüfung + Migration + Server, Bild-Backfill im Image) und `.dockerignore`
- [x] Workflow `ci.yml`: bei PRs `biome check` + `astro check`; bei Push auf `main` dieselben Checks, dann Build (linux/amd64), Push nach GHCR (privat, Tags `sha-<commit>` + `edge`; Deploy nur bei einem Release mit Versions-Tag, siehe README „Releases“), danach Deploy über die Dokploy-API (`compose.deploy`; der Deploy-Webhook ignoriert Aufrufe ohne GitHub-Push-Payload)
- [x] `docker-compose.yml` für Dokploy-Typ „Docker Compose“: nur die App + Volume `speisly-images`, externes `dokploy-network`, Env aus Dokploy, `pull_policy: always` (sonst bleibt `latest` alt)
- [ ] ~~Zero-Downtime und Rollback per Swarm (`start-first` + `failure_action: rollback`)~~: verworfen, der Dienst läuft als Compose wie das CRM; kurze Downtime beim Deploy, Rollback von Hand
- [x] Rollback von Hand: Workflow `rollback.yml` (setzt `IMAGE_TAG` auf eine Version oder `sha-<commit>`, deployt; `latest` bleibt)
- [x] Einrichtung auf dem Server (README „Deployment“): GitHub-Secrets, GHCR-Token in Dokploy, Compose-Dienst (Docker Compose, Autodeploy aus), Bilder-Volume, Umstellung von der Application

## 1c – Tech-Stack prüfen (Performance)

- [x] Ist-Stand messen (auf dem Image aus 1b): Erstaufruf mobil (TTFB/LCP, gedrosselt, ohne Cache) und wiederkehrende Besuche (Seitenwechsel, Service Worker, Browser-Cache)
- [x] Prüfen: Route Cache im Prozess (leer nach Deploy, wie lange bis wieder warm?), Komprimierung/HTTP-Caching hinter Traefik, Bundle/HTML-Größe, Fonts, Bilder, Service-Worker-Strategie
- [x] Bericht mit Zahlen und Vergleich zu Alternativen; Wechsel nur bei deutlich messbarem Gewinn: [`docs/perf-stack.md`](perf-stack.md). Ergebnis: kein Wechsel, Bildpriorität auf Tagesseiten korrigiert
- [x] Entschieden: Dialoge werden weiter im Leerlauf vorgeladen (~200 KB JS pro Erstaufruf, LCP unverändert, Bericht B2)
- Vorgabe: keine zusätzlichen Dienste (ein Container + Postgres)

## 2 – Rechtstexte und Moderation

- [x] Impressum `/impressum` + Footer-Link. **Abweichend vom Plan vorerst nur Kontaktformular** (ohne Name, Anschrift, E-Mail; § 5 DDG verlangt eigentlich Name und ladungsfähige Anschrift, also nachholen) plus DSA-Kontaktstelle (Art. 11/12)
- [x] Datenschutzerklärung überarbeiten: echter Verantwortlicher mit Kontaktdaten (Art. 13), Hoster netcup + Server-Logs, Kontakt-/Feedbackformular, Umami (fehlt bisher ganz), Web-Push mit Drittlandtransfer (Google/Apple, EU-US Data Privacy Framework), Telegram, OIDC, Aufsichtsbehörde Sachsen-Anhalt, OpenAI vormerken (siehe Schritt 4). Mit der Live-Seite abgleichen. Verantwortlicher vorerst optional per Env (`LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_EMAIL`), Pflicht, sobald das Impressum Name und Anschrift bekommt
- [x] IP-Hash: HMAC mit festem geheimem Salt (Env) statt SHA-256 ohne Salt; „Alles bleibt anonym“ und Datenschutztexte auf „pseudonym“ korrigieren; alte ungesalzene Hashes per Migration 0015 geleert
- [x] Meldefunktion (DSA): „Melden“ am Kommentar mit Grund und optionaler Begründung, gemeldet = sofort ausgeblendet bis zur Prüfung (auch erneut nach Freigabe), Admin-Benachrichtigung mit Freigeben/Ablehnen, Meldungen in /admin/comments oben, Kontaktstelle im Impressum

## 3 – Datenpipeline prüfen (vor Schritt 4)

- [x] Analyse auf einer DB-Kopie (Verbindung per `DATABASE_URL` zu einer Kopie): [`docs/datenpipeline.md`](datenpipeline.md)
- [x] Namenswechsel bei gleicher `src_id`: Häufigkeit, Muster, betroffene Bewertungen/Favoriten
- [x] Fehlerquellen: Sync-Läufe `failed`/`partial`, `error_log`, Telegram- und Admin-Push-Meldungen (Verdacht: Konflikte auf `meal_unique`, bestätigt)
- [x] Vorschlag für die Identität eines Gerichts: `src_id` bleibt, Name/Untertitel je Ausgabe, `meal_unique` entfällt
- [x] Entscheidung: Migration mit Rekonstruktion (exakt ab 28.10. aus `api_response`, davor aus `meal_change`), Sync und Tests angepasst; nur Studierendenpreis 0 verwirft ein Gericht, fehlende Preise als „–“; hängende Sync-Läufe beim Start abgeschlossen; Tests räumen `error_log`/`api_response` auf
- [x] Bewertungen am Gerichtsschlüssel statt an der Quell-ID (Gericht + Name, bei Sammelnamen wie Tagessuppe Name + Untertitel über alle IDs), Migration `0018_dish_key`
- [x] Favoriten (und Push „Favorit morgen“) ebenfalls am Gerichtsschlüssel; alte Favoriten rechnet der Browser einmalig um, die Push-Abos Migration `0019_favorites_dish_key`
- [x] Sync als Pipeline in `src/server/pipeline` (Holen, Laden, Planen, Zuordnen, Schreiben); neue Texte einmal zuordnen (`dish_text`): exakt, Tippfehler (≥ 0,90, ≤ 2 Änderungen, Wächterwörter), Graubereich per KI (OpenAI-kompatibel, Default `mistralai/Mistral-Small-4-119B-2603`), Migration `0020_dish_text`
- [x] Admin „Zuordnungen“ (`/admin/dishes`): Vorschläge zum Zusammenlegen (Tippfehler-Paare im Bestand, z. B. Qiunoa/Quinoa), Zuordnungen nach Quelle, Trennen und Zusammenlegen; Abschnitte auf Gericht- und Lauf-Seite, Kachel in der Übersicht
- [ ] Datenschutzerklärung: KI-Dienst für Gerichtsnamen nennen, sobald `AI_API_URL` gesetzt ist (keine Nutzerdaten)

## 4 – Mehrsprachigkeit

- [x] Oberfläche in 9 Sprachen (de, en, es, fr, it, tr, uk, ar mit RTL, zh), weitere Sprache = Config-Eintrag + Wörterbuch ([i18n.md](i18n.md)); Datenschutz und Impressum nur de/en; Admin bleibt deutsch
- [x] URLs: Deutsch ohne Präfix, `/en/…` (Routen per Integration, keine Kopien); Sprachwahl im Kopf, Vorschlag per Browsersprache, gewählte Sprache beim Einstieg von außen; `hreflang`, Cache und Pre-Warm je Sprache, Service Worker, OG-Bilder, Manifest, Push in der Sprache des Abos (Migration `0021_push_locale`)
- [x] UI-Texte: Wörterbuch-Dateien im Repo (`src/i18n/messages`, einmal per KI übersetzt, typgeprüft)
- [x] Zutaten/Allergene: feste Liste nach Code, einmal übersetzt; Mensa-Namen bleiben Eigennamen
- [ ] Übersetzungen von Muttersprachlern gegenlesen lassen (v. a. ar, zh, uk, tr; Install-Anleitung: Button-Namen der Browser)
- [x] Gerichte ([gerichte-uebersetzen.md](gerichte-uebersetzen.md)): Tabelle `dish_translation` (Migration `0022_dish_translation`, Schlüssel = Hash des Originaltexts, Rückwechsel kostet nichts), einmaliges Script `scripts/translate-dishes.ts` für den Bestand, danach Stufe „Übersetzen“ im Sync (alle Sprachen je Aufruf, Pakete zu 20, höchstens 200 Texte je Lauf); bei Fehler Deutsch + erneuter Versuch beim nächsten Sync, ohne KI keine Übersetzung. Gleicher KI-Zugang wie die Zuordnung, eigenes Modell `AI_TRANSLATE_MODEL` (Default `google/gemma-4-31B-it`); Script ohne Angabe nur 5 Texte zum Ansehen, `--limit`/`--all` für mehr. Anzeige: Speiseplan, Detailseite (mit „Original: …“ und Beilagen), Favoriten, Push, OG-Bild (ar/uk/zh: englischer Name)
- [x] Admin: Übersetzungen je Gericht auf `/admin/meal/[id]`, „Neu übersetzen“ (löscht und übersetzt sofort neu), kein Editieren; Karte „KI-Übersetzung“ in der Übersicht
- [ ] Datenschutzerklärung: KI-Dienst nennen (nur Gerichtsnamen, keine Nutzerdaten), zusammen mit dem offenen Punkt aus Schritt 3; Wortlaut ist rechtlich geprüft, deshalb nicht automatisch ergänzt
