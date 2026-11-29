/**
 * Mobile Messung aus Nutzersicht (Roadmap 1c): Erstaufruf und wiederkehrende
 * Besuche unter gedrosseltem Netz, mit echtem Browser.
 *
 * Gedrosselt wird nicht im Browser, sondern auf der Leitung (Toxiproxy vor
 * einem TLS-Proxy mit HTTP/2, siehe docs/perf-stack.md). So gilt die Drossel
 * auch für TLS-Handshakes und für Anfragen des Service Workers, die
 * DevTools-Drosselung des Tabs nicht erfasst. Die CPU drosselt CDP (4×).
 *
 * Szenarien je Seite:
 *  - cold:        neuer Browser-Kontext, leerer Cache, kein Service Worker
 *  - repeat:      dieselbe Seite noch einmal (HTTP-Cache warm, ohne SW)
 *  - next:        andere Seite desselben Typs (HTML neu, CSS/JS/Font im Cache)
 *  - sw-repeat:   wie repeat, aber Seite vom Service Worker kontrolliert
 *  - sw-next:     wie next, mit Service Worker (nach seinem „warm“)
 *
 * Aufruf:
 *   DATABASE_URL=… bun scripts/perf/mobile.ts --base https://localhost:8443 \
 *     [--runs 3] [--cpu 4] [--pages home,day-future] [--out docs/perf/x.json]
 */

import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { Pool } from "pg";
import { type BrowserContext, chromium, type Page } from "playwright-core";

const { values: args } = parseArgs({
  options: {
    base: { type: "string", default: "https://localhost:8443" },
    runs: { type: "string", default: "3" },
    cpu: { type: "string", default: "4" },
    pages: { type: "string" },
    out: { type: "string" },
    label: { type: "string", default: "mobile" },
    // plain: nur cold/repeat/next, sw: nur sw-*, sonst beides
    only: { type: "string" },
    // SPKI-Hashes (base64, kommagetrennt) des lokalen TLS-Zertifikats, siehe
    // docs/perf-stack.md. Nur ein so vertrautes Zertifikat zählt als gültig:
    // Über Verbindungen mit Zertifikatsfehler legt Chrome nichts im
    // HTTP-Cache ab, wiederkehrende Besuche wären dann nicht messbar
    spki: { type: "string", default: process.env.PERF_SPKI },
    chromium: {
      type: "string",
      default: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium",
    },
  },
});

const BASE = args.base.replace(/\/$/, "");
const RUNS = Number(args.runs);
const CPU = Number(args.cpu);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const BLOCKED = ["*stats.speisly.de*", "*meine-mensa.de*"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Target = { name: string; path: string; next: string };

/** Seiten wie scripts/perf/measure.ts, dazu je eine „nächste“ Seite */
async function discover(): Promise<Target[]> {
  const rows = async (sql: string) => (await pool.query(sql)).rows;
  const future = await rows(
    `select distinct to_char(date, 'YYYY-MM-DD') as d from mensa_meal
      where date > current_date order by d limit 2`
  );
  const past = await rows(
    `select distinct to_char(date, 'YYYY-MM-DD') as d from mensa_meal
      where date <= current_date - interval '30 days' order by d desc limit 2`
  );
  const meals = await rows(
    `select mm.meal_id, mm.id as mmid from mensa_meal mm
      where mm.date = (select max(date) from mensa_meal where date <= current_date)
      order by mm.id limit 2`
  );
  const meal = (i: number) => `/meal/${meals[i].meal_id}?mmid=${meals[i].mmid}`;
  return [
    { name: "home", path: "/", next: `/day/${future[0].d}` },
    {
      name: "day-future",
      path: `/day/${future[0].d}`,
      next: `/day/${future[1].d}`,
    },
    { name: "day-past", path: `/day/${past[0].d}`, next: `/day/${past[1].d}` },
    { name: "meal-detail", path: meal(0), next: meal(1) },
    { name: "static", path: "/datenschutz", next: "/kontakt" },
  ];
}

// Web-Vitals im Dokument sammeln (gepuffert, damit nichts verloren geht)
const VITALS = `
  window.__v = { lcp: 0, fcp: 0, cls: 0, lcpEl: "" };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      window.__v.lcp = e.startTime;
      const tag = e.element ? e.element.tagName.toLowerCase() : "?";
      window.__v.lcpEl = e.url ? tag + " " + new URL(e.url).pathname : tag;
    }
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (e.name === "first-contentful-paint") window.__v.fcp = e.startTime;
  }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (!e.hadRecentInput) window.__v.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
`;

type Sample = {
  ttfb: number;
  fcp: number;
  lcp: number;
  load: number;
  cls: number;
  requests: number;
  fromNetwork: number;
  viaServiceWorker: number;
  transferKB: number;
  swControlled: boolean;
  lcpElement: string;
};

async function newContext(
  instance: Awaited<ReturnType<typeof chromium.launch>>,
  sw: boolean
) {
  const context = await instance.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: sw ? "allow" : "block",
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36",
  });
  await context.addInitScript(VITALS);
  return context;
}

async function visit(context: BrowserContext, path: string): Promise<Sample> {
  const page: Page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU });
  // Analytics nicht mitmessen. Bewusst per CDP statt `context.route()`:
  // Playwright schaltet bei aktivem Routing den HTTP-Cache ab, dann wären
  // wiederkehrende Besuche nicht messbar
  await cdp.send("Network.enable");
  await cdp.send("Network.setBlockedURLs", { urls: BLOCKED });
  await page.goto(BASE + path, { waitUntil: "load", timeout: 120_000 });
  // LCP kann nach `load` noch wechseln (späte Bilder)
  await sleep(1500);
  const sample = await page.evaluate(() => {
    const nav = performance.getEntriesByType(
      "navigation"
    )[0] as PerformanceNavigationTiming;
    const res = performance.getEntriesByType(
      "resource"
    ) as PerformanceResourceTiming[];
    const all = [nav, ...res];
    const v = (
      window as unknown as {
        __v: { lcp: number; fcp: number; cls: number; lcpEl: string };
      }
    ).__v;
    // workerStart > 0: Antwort kam über den Service Worker (aus seinem Cache
    // oder von ihm aus dem Netz geholt, das verrät transferSize dann nicht)
    const direct = all.filter((e) => e.workerStart === 0);
    return {
      ttfb: nav.responseStart,
      fcp: v.fcp,
      lcp: v.lcp,
      load: nav.loadEventEnd,
      cls: v.cls,
      requests: all.length,
      // ohne Service Worker: transferSize 0 = aus dem HTTP-Cache
      fromNetwork: direct.filter((e) => e.transferSize > 0).length,
      viaServiceWorker: all.length - direct.length,
      transferKB: direct.reduce((s, e) => s + e.transferSize, 0) / 1024,
      swControlled: Boolean(navigator.serviceWorker?.controller),
      lcpElement: v.lcpEl,
    };
  });
  await page.close();
  return sample;
}

/** Service Worker aktiv und „warm“ (Seiten vorgeladen) abwarten */
async function settleServiceWorker(context: BrowserContext) {
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "load" });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // warm lädt bis zu 4 Seiten über die gedrosselte Leitung
  await sleep(15_000);
  await page.close();
}

function median(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function summarize(samples: Sample[]) {
  const num = (k: keyof Sample) =>
    Math.round(median(samples.map((s) => s[k] as number)) * 10) / 10;
  return {
    ttfbMs: num("ttfb"),
    fcpMs: num("fcp"),
    lcpMs: num("lcp"),
    loadMs: num("load"),
    cls: Math.round(median(samples.map((s) => s.cls)) * 1000) / 1000,
    requests: num("requests"),
    fromNetwork: num("fromNetwork"),
    viaServiceWorker: num("viaServiceWorker"),
    transferKB: num("transferKB"),
    swControlled: samples.every((s) => s.swControlled),
    lcpElement: samples.at(-1)?.lcpElement,
    runs: samples.length,
  };
}

const browser = await chromium.launch({
  executablePath: args.chromium,
  args: args.spki ? [`--ignore-certificate-errors-spki-list=${args.spki}`] : [],
});
const selected = args.pages?.split(",");
const targets = (await discover()).filter(
  (t) => !selected || selected.includes(t.name)
);
const results: Record<string, Record<string, unknown>> = {};

for (const t of targets) {
  console.error(`[mobile] ${t.name} ${t.path}`);
  const s: Record<string, Sample[]> = {
    cold: [],
    repeat: [],
    next: [],
    "sw-repeat": [],
    "sw-next": [],
  };
  for (let i = 0; i < RUNS; i++) {
    if (args.only !== "sw") {
      const plain = await newContext(browser, false);
      s.cold.push(await visit(plain, t.path));
      s.repeat.push(await visit(plain, t.path));
      s.next.push(await visit(plain, t.next));
      await plain.close();
    }
    if (args.only !== "plain") {
      const withSw = await newContext(browser, true);
      await settleServiceWorker(withSw);
      await visit(withSw, t.path); // erster kontrollierter Aufruf füllt den Cache
      s["sw-repeat"].push(await visit(withSw, t.path));
      s["sw-next"].push(await visit(withSw, t.next));
      await withSw.close();
    }
  }
  results[t.name] = {
    path: t.path,
    next: t.next,
    ...Object.fromEntries(
      Object.entries(s)
        .filter(([, v]) => v.length > 0)
        .map(([k, v]) => [k, summarize(v)])
    ),
  };
}

await browser.close();
await pool.end();
const json = JSON.stringify(
  {
    label: args.label,
    base: BASE,
    date: new Date().toISOString(),
    cpuSlowdown: CPU,
    runs: RUNS,
    pages: results,
  },
  null,
  2
);
if (args.out) {
  await writeFile(args.out, `${json}\n`);
  console.error(`[mobile] written to ${args.out}`);
} else {
  console.log(json);
}
