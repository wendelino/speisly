/**
 * Sprache beim Einstieg von außen: Regel (src/i18n/entry-locale.mjs) und
 * Umleitung im Start-Wrapper (server/locale-redirect.mjs)
 */
import { describe, expect, test } from "bun:test";
import {
  acceptedLanguages,
  localeRedirect,
} from "../server/locale-redirect.mjs";
import { entryRedirect } from "../src/i18n/entry-locale.mjs";
import { LEGAL_PATHS, LOCALE_CODES } from "../src/i18n/locale-codes.mjs";

const SITE_LOCALES = { locales: LOCALE_CODES, legalPaths: LEGAL_PATHS };
const rule = (
  pathname: string,
  chosen: string | null,
  languages: string[] = []
) => entryRedirect({ pathname, chosen, languages }, SITE_LOCALES);

describe("entryRedirect", () => {
  test("gewählte Sprache gewinnt", () => {
    expect(rule("/es/meal/abc", "de")).toBe("/meal/abc");
    expect(rule("/es", "de")).toBe("/");
    expect(rule("/meal/abc", "fr")).toBe("/fr/meal/abc");
    expect(rule("/", "fr")).toBe("/fr");
    expect(rule("/es/day/2026-12-01", "en", ["es"])).toBe("/en/day/2026-12-01");
    expect(rule("/es/meal/abc", "es", ["de"])).toBeNull();
    expect(rule("/meal/abc", "de", ["en"])).toBeNull();
  });

  test("ohne Wahl: fremde Sprache in die erste unterstützte Browsersprache", () => {
    expect(rule("/es/meal/abc", null, ["de-DE", "de", "en"])).toBe("/meal/abc");
    expect(rule("/es", null, ["en-US", "en"])).toBe("/en");
    expect(rule("/es", null, ["pl", "fr"])).toBe("/fr");
    // Browser versteht die Sprache der Seite
    expect(rule("/es/meal/abc", null, ["en", "es"])).toBeNull();
    // keine unterstützte Sprache oder keine Angabe: Seite bleibt
    expect(rule("/es/meal/abc", null, ["pl"])).toBeNull();
    expect(rule("/es/meal/abc", null, [])).toBeNull();
  });

  test("ohne Wahl bleiben deutsche Seiten deutsch (Hinweis statt Umleitung)", () => {
    expect(rule("/meal/abc", null, ["en"])).toBeNull();
    expect(rule("/", null, ["fr"])).toBeNull();
  });

  test("Rechtstexte nur auf Deutsch und Englisch", () => {
    expect(rule("/datenschutz", "fr")).toBe("/en/datenschutz");
    expect(rule("/en/datenschutz", "fr")).toBeNull();
    expect(rule("/en/impressum", "de")).toBe("/impressum");
    expect(rule("/en/impressum/", "de")).toBe("/impressum/");
  });

  test("ungültige Wahl wird ignoriert", () => {
    expect(rule("/es/meal/abc", "xx")).toBeNull();
    expect(rule("/es/meal/abc", "xx", ["de"])).toBe("/meal/abc");
  });

  test("in sich geschlossen (läuft per toString im Browser)", () => {
    const copy = new Function(`return (${entryRedirect.toString()})`)();
    expect(
      copy(
        { pathname: "/es/meal/x", chosen: "de", languages: [] },
        SITE_LOCALES
      )
    ).toBe("/meal/x");
  });
});

describe("acceptedLanguages", () => {
  test("nach Gewicht, ohne q=0 und *", () => {
    expect(acceptedLanguages("de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7")).toEqual([
      "de-DE",
      "de",
      "en-US",
      "en",
    ]);
    expect(acceptedLanguages("en;q=0.5, fr, es;q=0, *;q=0.1")).toEqual([
      "fr",
      "en",
    ]);
    expect(acceptedLanguages(undefined)).toEqual([]);
  });
});

describe("localeRedirect", () => {
  const SITE = "https://speisly.example";
  const nav = (
    url: string,
    headers: Record<string, string> = {},
    method = "GET"
  ) =>
    localeRedirect(
      {
        method,
        url,
        headers: {
          host: "localhost:4321",
          "sec-fetch-mode": "navigate",
          ...headers,
        },
      },
      SITE
    );

  test("geteilter spanischer Link, deutscher Browser", () => {
    expect(
      nav("/es/meal/abc?mmid=7", { "accept-language": "de-DE,de;q=0.9" })
    ).toBe("/meal/abc?mmid=7");
  });

  test("Cookie entscheidet vor der Browsersprache", () => {
    expect(
      nav("/es/meal/abc", {
        cookie: "speisly_sort=price; speisly-locale=en",
        "accept-language": "es",
      })
    ).toBe("/en/meal/abc");
    expect(nav("/meal/abc", { cookie: "speisly-locale=tr" })).toBe(
      "/tr/meal/abc"
    );
  });

  test("Navigation innerhalb der Seite bleibt", () => {
    const headers = { cookie: "speisly-locale=en" };
    expect(
      nav("/meal/abc", { ...headers, referer: `${SITE}/en/meal/xyz` })
    ).toBeNull();
    expect(
      nav("/meal/abc", { ...headers, referer: "http://localhost:4321/" })
    ).toBeNull();
    expect(
      nav("/meal/abc", { ...headers, referer: "https://chat.example/" })
    ).toBe("/en/meal/abc");
  });

  test("nur Seiten-Navigationen", () => {
    const headers = { cookie: "speisly-locale=en" };
    expect(
      nav("/meal/abc", { ...headers, "sec-fetch-mode": "cors" })
    ).toBeNull();
    expect(nav("/meal/abc", headers, "POST")).toBeNull();
    for (const url of [
      "/api/sync",
      "/admin",
      "/admin/meals",
      "/_actions/rating.save",
      "/_server-islands/x",
      "/_astro/a.js",
      "/img/x.avif",
      "/og/meal/x.jpg",
      "/sw.js",
      "/manifest.webmanifest",
      "/favicon.ico",
      "/es/manifest.webmanifest",
    ]) {
      expect(nav(url, headers)).toBeNull();
    }
  });

  test("Crawler (ohne Sec-Fetch-Mode) sehen jede Sprachfassung", () => {
    expect(
      localeRedirect(
        {
          method: "GET",
          url: "/es/meal/abc",
          headers: { "accept-language": "en" },
        },
        SITE
      )
    ).toBeNull();
  });

  test("leitet nie auf einen fremden Host um", () => {
    for (const url of [
      "/en//evil.example/",
      "/en//evil.example/x",
      "/en/\\evil.example/",
    ]) {
      expect(nav(url, { cookie: "speisly-locale=de" })).toBeNull();
    }
  });
});
