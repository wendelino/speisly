import { describe, expect, test } from "bun:test";
import { buildRobots, buildSitemap } from "./sitemap";

describe("buildSitemap", () => {
  const xml = buildSitemap("https://speisly.de", [
    "/",
    "/impressum",
    "/meal/a&b",
  ]);

  test("every page in every language, legal pages only de/en", () => {
    expect(xml).toContain("<loc>https://speisly.de/</loc>");
    expect(xml).toContain("<loc>https://speisly.de/en</loc>");
    expect(xml).toContain("<loc>https://speisly.de/impressum</loc>");
    expect(xml).toContain("<loc>https://speisly.de/en/impressum</loc>");
    expect(xml).not.toContain("/fr/impressum");
    expect(xml).toContain("<loc>https://speisly.de/fr/meal/a&amp;b</loc>");
  });
});

describe("buildRobots", () => {
  test("production names the sitemap, preview does not", () => {
    expect(buildRobots("https://speisly.de", false)).toContain(
      "Sitemap: https://speisly.de/sitemap.xml"
    );
    expect(buildRobots("https://test.speisly.de", true)).not.toContain(
      "Sitemap"
    );
  });
});
