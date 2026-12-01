# Tech-Stack-Prüfung: Performance

Messung des Produktions-Images aus Nutzersicht (mobil, gedrosselt) und auf dem Server, mit Vergleich zu Alternativen. Vorgabe: keine zusätzlichen Dienste (ein Container + Postgres), Wechsel nur bei deutlich messbarem Gewinn. Stand 29.11.2026.

**Ergebnis:** Der Stack bleibt, wie er ist. Der Server braucht für eine gecachte Seite ~3 ms, ein ungecachter Render 25–45 ms. Beim Nutzer kommt davon nichts an, die Zeit geht auf der Funkstrecke verloren (Round-Trips, Bandbreite). Kein anderes Framework, keine andere Runtime und kein anderer Cache kann daran etwas ändern. Geändert wurde nur die Bildpriorität auf den Speiseplänen (B1). Das Vorladen der Dialoge bleibt (B2).

## Kernzahlen

Container auf 2 CPU-Kerne begrenzt, Seed-Daten mit Bildern, Browser 390×844, CPU 4× gedrosselt, Drossel auf der Leitung (gilt auch für TCP/TLS-Handshakes und den Service Worker).

| | 4G langsam (RTT 150 ms, 1,6 Mbit/s) | 4G gut (RTT 60 ms, 9 Mbit/s) |
|---|---|---|
| LCP Erstaufruf | 1,0–1,4 s | 0,45–0,85 s |
| LCP gleiche Seite erneut | 0,4–0,5 s (nur ein 304 auf das HTML) | ~0,3–0,4 s |
| LCP Seitenwechsel | 0,4–0,7 s (nur HTML ~17–19 KB gzip und neue Bilder) | ~0,3–0,4 s |

- **TTFB** beim Erstaufruf ~370 ms, fast nur Round-Trips (TCP + TLS + Request). Der Server selbst: 2,6–4,2 ms p50 bei gecachten Seiten, 0 DB-Queries pro Request.
- **Service Worker:** kein messbarer Vorteil gegenüber dem HTTP-Cache (Seiten network-first, also ein Round-Trip wie ohne). Er ist für Offline und schlechtes Netz gedacht (Timeout 4 s, dann die gespeicherte Fassung).
- **Leerer Route Cache nach einem Deploy:** Der erste Request überhaupt kostet ~¼ s (Module, DB-Verbindung), jede weitere Seite beim ersten Aufruf 10–45 ms, danach ein HIT. Ein gemeinsamer Cache (Redis o. Ä.) brächte nichts Messbares.
- **CLS** war in allen Läufen 0.

## B1: Bildpriorität nur ganz oben

Auf den Tagesseiten bekamen die ersten drei Bilder **jeder Mensa** `loading="eager"` und `fetchpriority="high"`, also ~20 Bilder mit hoher Priorität, die meisten weit unter dem sichtbaren Bereich. Sie konkurrierten mit CSS, Font und dem eigentlichen LCP-Bild. Jetzt bekommen nur die ersten drei Bilder der obersten Mensa diesen Vorrang (`src/components/meal/meal-list.astro`), alle anderen laden lazy.

Gewinn (4G langsam): LCP kalt ~60 ms besser, 35–55 KB weniger beim Erstaufruf. Klein, aber kostenlos. Hat jemand die oberste Mensa per Filter ausgeblendet, laden die sichtbaren Bilder ohne Vorrang, aber trotzdem sofort (sie liegen im Viewport).

## B2: Dialoge im Leerlauf vorladen (bleibt)

Nach dem `load`-Event laden die Seiten im Leerlauf Filter- und Kalenderdialog und rendern sie geschlossen vor, ebenso `motion` für die Wischgeste. Bewertungs- und Cookie-Dialog laden auf den Seiten, die sie haben, ebenfalls im Leerlauf (`idle: true` in `lib/load-on-intent.ts`). Damit öffnet sich ein Dialog beim ersten Antippen ohne Wartezeit.

Das kostet auf jedem Erstaufruf **~200 KB JavaScript (gzip)** statt 4,5 KB, also das Doppelte bis Vierfache an Daten. LCP und Ladezeit ändern sich nicht (es läuft nach dem Seitenaufbau), TBT bleibt unter ~100 ms. Bei späteren Besuchen kommt es bis zum nächsten Deploy aus dem Cache.

**Entscheidung:** Es bleibt beim Vorladen, sofort öffnende Dialoge gehen vor. Erwogen, nicht umgesetzt: nur bei Absicht laden (Hover/Touch/Fokus gibt es schon; erster Dialog dann nach ~0,5–1 s bei 4G langsam) oder Vorladen abschalten bei `saveData` bzw. 2G/3G.

## Vergleich mit Alternativen

| Alternative | Erwarteter Gewinn | Bewertung |
|---|---|---|
| Andere Runtime (Node statt Bun) | Server-Zeit bei HIT 3 ms von ≥ 1 000 ms LCP: < 1 % | kein Wechsel |
| Anderes Framework (z. B. statisches HTML, anderes SSR) | wie oben. JS ohne Vorladen 4,5 KB, HTML 17–19 KB gzip; nichts Nennenswertes einzusparen, was nicht schon B2 ist | kein Wechsel |
| Prerendering beim Build | verboten (alles zur Laufzeit, ein Image für alle Umgebungen) und nicht schneller als ein Cache-HIT | entfällt |
| Gemeinsamer Cache (Redis) | MISS kostet 10–45 ms einmal pro Seite und Deploy | zusätzlicher Dienst, entfällt |
| CDN | spart die RTT zum Edge, für Nutzer in Mitteldeutschland wenige ms | zusätzlicher Dienst, entfällt |
| Komprimierung im Proxy statt in der App | keiner. Die App komprimiert Brotli und hält das Ergebnis im LRU (~0,3 ms pro HIT) | bleibt in der App |
| Brotli q11 beim Build für Assets | ~1–2 KB weniger CSS, einmalig pro Deploy | nicht lohnend |
| CSS inline ins HTML | spart beim Erstaufruf einen Round-Trip (~150 ms bei 4G langsam), kostet ~12 KB auf jedem HTML, auch bei Seitenwechseln | nicht umgesetzt; möglicher Versuch, wenn Erstaufrufe wichtiger werden als Seitenwechsel |
| Service Worker: Seiten stale-while-revalidate statt network-first | spart bei wiederkehrenden Besuchen ~1 RTT, zeigt aber kurz einen veralteten Plan (Preise, Ausverkauft) | nicht umgesetzt, aktuelle Daten sind wichtiger |
| 103 Early Hints | hilft nur bei langer Server-Denkzeit (hier ~3 ms) | entfällt |

## Server messen

`scripts/perf/measure.ts` misst TTFB, Durchsatz, HTML-Größe, JS-Bytes und DB-Queries pro Request (optional Lighthouse). Dafür braucht Postgres `pg_stat_statements`:

```bash
docker run -d --name perf-pg -p 55432:5432 -e POSTGRES_PASSWORD=perf \
  -e POSTGRES_DB=speisly postgres:16 \
  -c shared_preload_libraries=pg_stat_statements -c pg_stat_statements.track=all
docker exec perf-pg psql -U postgres -d speisly -c "create extension pg_stat_statements"
export DATABASE_URL=postgres://postgres:perf@localhost:55432/speisly
bun db:migrate && bun scripts/dev/seed.ts

# Server starten (bun run build && bun run start), dann:
bun scripts/perf/measure.ts --base http://localhost:4321 \
  --chromium "<Pfad zu Chrome>" [--lighthouse] --out <datei>.json
```
