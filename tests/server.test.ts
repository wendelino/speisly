/**
 * Start-Wrapper (server/): Komprimierung, Cron-Aufrufe und Prüfung der
 * Umgebung. Den Zusammenbau mit dem echten Astro-Build prüft
 * scripts/e2e/smoke.ts.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import http from "node:http";
import type { AddressInfo } from "node:net";
import zlib from "node:zlib";
import { DEFAULT_MEINE_MENSA_API_URL, envSchema } from "../env-schema.mjs";
import { createCompression, negotiateEncoding } from "../server/compress.mjs";
import { startCron, triggerSync } from "../server/cron.mjs";
import { invalidEnv } from "../server/env.mjs";
import { securityHeaders } from "../server/security-headers.mjs";

describe("negotiateEncoding", () => {
  test("prefers brotli, respects q=0", () => {
    expect(negotiateEncoding("gzip, deflate, br, zstd")).toBe("br");
    expect(negotiateEncoding("gzip")).toBe("gzip");
    expect(negotiateEncoding("br;q=0, gzip;q=0.5")).toBe("gzip");
    expect(negotiateEncoding("identity")).toBeNull();
    expect(negotiateEncoding("*")).toBe("br");
    expect(negotiateEncoding(undefined)).toBeNull();
  });
});

test("gleichzeitige Anfragen zählen im LRU nur einmal", async () => {
  const bodies = ["a", "b"].map((c) => `<p>${c}${"Speiseplan ".repeat(500)}`);
  const compression = createCompression({ maxBytes: 400 });
  const server = http.createServer((req, res) =>
    compression(req, res, () => {
      res.writeHead(200, { "content-type": "text/html" });
      res.end(bodies[Number(req.url?.slice(1))]);
    })
  );
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  const load = async (page: number) =>
    (await fetch(`http://127.0.0.1:${port}/${page}`)).text();
  await Promise.all(Array.from({ length: 20 }, () => load(0)));
  await load(1);
  await load(1);
  expect(compression.lru.size).toBe(2);
  server.close();
});

describe("compression middleware", () => {
  const html = `<!doctype html><p>${"Speiseplan ".repeat(2000)}</p>`;
  const compression = createCompression();
  let server: http.Server;
  let base: string;

  beforeAll(async () => {
    server = http.createServer((req, res) =>
      compression(req, res, () => {
        if (req.url === "/html") {
          // wie Astro: writeHead mit Header-Objekt, dann Chunks
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          res.write(html.slice(0, 5000));
          res.write(Buffer.from(html.slice(5000)));
          res.end();
        } else if (req.url === "/small") {
          res.writeHead(200, { "content-type": "application/json" });
          res.end('{"ok":true}');
        } else if (req.url === "/image") {
          // wie send: setHeader + Stream
          res.setHeader("Content-Type", "image/avif");
          res.setHeader("Content-Length", "3000");
          res.end(Buffer.alloc(3000, 1));
        } else if (req.url === "/redirect") {
          res.writeHead(301, { location: "/" });
          res.end();
        } else {
          res.writeHead(500, { "content-type": "text/html" });
          res.end(html);
        }
      })
    );
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());

  async function get(
    path: string,
    encoding?: string,
    headers: Record<string, string> = {}
  ) {
    const res = await new Promise<http.IncomingMessage>((resolve) =>
      http.get(
        `${base}${path}`,
        {
          headers: encoding
            ? { "accept-encoding": encoding, ...headers }
            : headers,
        },
        resolve
      )
    );
    const chunks: Buffer[] = [];
    for await (const c of res) {
      chunks.push(c as Buffer);
    }
    return { res, raw: Buffer.concat(chunks) };
  }

  test("brotli and gzip, identical content, Vary + Content-Length", async () => {
    const br = await get("/html", "gzip, br");
    expect(br.res.headers["content-encoding"]).toBe("br");
    expect(br.res.headers.vary).toBe("Accept-Encoding");
    expect(Number(br.res.headers["content-length"])).toBe(br.raw.length);
    expect(zlib.brotliDecompressSync(br.raw).toString()).toBe(html);
    expect(br.raw.length).toBeLessThan(html.length / 10);

    const gz = await get("/html", "gzip");
    expect(gz.res.headers["content-encoding"]).toBe("gzip");
    expect(zlib.gunzipSync(gz.raw).toString()).toBe(html);
  });

  test("identical bodies come from the LRU", async () => {
    const before = compression.stats.lruHits;
    await get("/html", "br");
    await get("/html", "br");
    expect(compression.stats.lruHits).toBe(before + 2);
  });

  test("ETag from the content, 304 on If-None-Match", async () => {
    const first = await get("/html", "br");
    const etag = first.res.headers.etag as string;
    expect(etag.startsWith('W/"')).toBe(true);
    expect((await get("/html", "gzip")).res.headers.etag).toBe(etag);

    const again = await get("/html", "br", { "if-none-match": etag });
    expect(again.res.statusCode).toBe(304);
    expect(again.raw.length).toBe(0);
    expect(again.res.headers.etag).toBe(etag);

    const changed = await get("/html", "br", { "if-none-match": 'W/"x"' });
    expect(changed.res.statusCode).toBe(200);

    const error = await get("/error", "br", { "if-none-match": "*" });
    expect(error.res.statusCode).toBe(500);
    expect(error.res.headers.etag).toBeUndefined();
  });

  test("no compression without Accept-Encoding, for small bodies, images, redirects, errors", async () => {
    const plain = await get("/html");
    expect(plain.res.headers["content-encoding"]).toBeUndefined();
    expect(plain.raw.toString()).toBe(html);

    const small = await get("/small", "br");
    expect(small.res.headers["content-encoding"]).toBeUndefined();
    expect(small.raw.toString()).toBe('{"ok":true}');

    const image = await get("/image", "br");
    expect(image.res.headers["content-encoding"]).toBeUndefined();
    expect(image.raw.length).toBe(3000);

    const redirect = await get("/redirect", "br");
    expect(redirect.res.statusCode).toBe(301);
    expect(redirect.res.headers.location).toBe("/");

    const error = await get("/error", "br");
    expect(error.res.statusCode).toBe(500);
    expect(error.res.headers["content-encoding"]).toBeUndefined();
    expect(error.raw.toString()).toBe(html);
  });
});

describe("cron", () => {
  test("triggerSync posts with bearer token and JSON content type", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = ((url: string, init: RequestInit) => {
      calls.push({ url, init });
      return Promise.resolve(
        Response.json({ changedDates: ["2026-10-07"], changedMealIds: [] })
      );
    }) as unknown as typeof fetch;
    const ok = await triggerSync({
      baseUrl: "http://127.0.0.1:4321",
      token: "geheim",
      scope: "today",
      fetch: fake,
    });
    expect(ok).toBe(true);
    expect(calls[0].url).toBe("http://127.0.0.1:4321/api/sync?scope=today");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].init.headers).toEqual({
      Authorization: "Bearer geheim",
      "Content-Type": "application/json",
    });
  });

  test("triggerSync calls /api/notify for the notify scope", async () => {
    const calls: string[] = [];
    const fake = ((url: string) => {
      calls.push(url);
      return Promise.resolve(Response.json({ day: "2026-10-08", sent: 2 }));
    }) as unknown as typeof fetch;
    const ok = await triggerSync({
      baseUrl: "http://127.0.0.1:4321",
      token: "geheim",
      scope: "notify",
      fetch: fake,
    });
    expect(ok).toBe(true);
    expect(calls).toEqual(["http://127.0.0.1:4321/api/notify"]);
  });

  test("triggerSync reports failures instead of throwing", async () => {
    const failing = (() =>
      Promise.resolve(
        Response.json({ error: "x" }, { status: 500 })
      )) as unknown as typeof fetch;
    expect(
      await triggerSync({
        baseUrl: "",
        token: "",
        scope: "week",
        fetch: failing,
      })
    ).toBe(false);
    const throwing = (() =>
      Promise.reject(new Error("down"))) as unknown as typeof fetch;
    expect(
      await triggerSync({
        baseUrl: "",
        token: "",
        scope: "week",
        fetch: throwing,
      })
    ).toBe(false);
  });

  test("startCron registers four jobs in Berlin time", () => {
    const cron = startCron({ baseUrl: "http://127.0.0.1:1", token: "x" });
    expect(cron.jobs).toHaveLength(4);
    const midnight = cron.jobs[2].nextDate().setZone("Europe/Berlin");
    expect([midnight.hour, midnight.minute]).toEqual([0, 1]);
    cron.stop();
    expect(cron.jobs.every((j) => !j.isActive)).toBe(true);
  });
});

describe("invalidEnv", () => {
  const valid = {
    SITE_URL: "https://speisly.example",
    DATABASE_URL: "postgresql://u:p@localhost/db",
    JWT_SECRET: "s",
    IP_HASH_SECRET: "i",
    ALLERGEN_INFO_URL: "https://allergene.example.test/",
  };

  test("required values are enough, optional services may be missing", () => {
    expect(invalidEnv(envSchema, valid)).toEqual([]);
  });

  test("reports missing and invalid values without their content", () => {
    const errors = invalidEnv(envSchema, {
      ...valid,
      DATABASE_URL: "",
      SITE_URL: "speisly.example",
      UMAMI_SCRIPT_URL: "geheim kein url",
    });
    expect(errors).toEqual([
      "SITE_URL ist ungültig (url, startsWith)",
      "DATABASE_URL fehlt",
      "UMAMI_SCRIPT_URL ist ungültig (url)",
    ]);
    expect(errors.join()).not.toContain("geheim");
  });

  // ohne /api liefert meine-mensa.de eine HTML-404 und jeder Sync schlägt fehl
  test("meine-mensa default points to the API path", () => {
    expect(DEFAULT_MEINE_MENSA_API_URL).toBe("https://meine-mensa.de/api");
  });
});

describe("securityHeaders", () => {
  test("production: CSP with Umami host, HSTS, no noindex", () => {
    const headers = securityHeaders({
      siteUrl: "https://speisly.de",
      umamiScriptUrl: "https://stats.speisly.de/script.js",
    });
    const csp = headers["Content-Security-Policy"];
    expect(csp).toContain(
      "script-src 'self' 'unsafe-inline' https://stats.speisly.de"
    );
    expect(csp).toContain("connect-src 'self' https://stats.speisly.de");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(headers["Strict-Transport-Security"]).toBe("max-age=31536000");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Robots-Tag"]).toBeUndefined();
  });

  test("preview: noindex, no Umami host; no HSTS over http", () => {
    const headers = securityHeaders({
      siteUrl: "http://localhost:4321",
      umamiScriptUrl: "https://stats.speisly.de/script.js",
      preview: true,
    });
    expect(headers["X-Robots-Tag"]).toBe("noindex, nofollow");
    expect(headers["Content-Security-Policy"]).not.toContain(
      "stats.speisly.de"
    );
    expect(headers["Strict-Transport-Security"]).toBeUndefined();
  });

  test("PREVIEW is a boolean flag", () => {
    const base = {
      SITE_URL: "https://speisly.example",
      DATABASE_URL: "postgresql://u:p@localhost/db",
      JWT_SECRET: "s",
      IP_HASH_SECRET: "i",
    };
    expect(invalidEnv(envSchema, { ...base, PREVIEW: "true" })).toEqual([]);
    expect(invalidEnv(envSchema, { ...base, PREVIEW: "1" })).toEqual([
      "PREVIEW ist ungültig (type)",
    ]);
  });
});
