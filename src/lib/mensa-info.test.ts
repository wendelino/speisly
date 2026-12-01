import { describe, expect, test } from "bun:test";
import { MENSA_INFO, mensaDisplayName } from "./mensa-info";

describe("mensaDisplayName", () => {
  test("API name without own name or entry", () => {
    expect(mensaDisplayName("gibt-es-nicht", "Mensa X")).toBe("Mensa X");
    const [slug, info] = Object.entries(MENSA_INFO).find(
      ([, entry]) => !(entry as { name?: string }).name
    ) ?? ["", {}];
    if (slug) {
      expect(info).toBeDefined();
      expect(mensaDisplayName(slug, "API-Name")).toBe("API-Name");
    }
  });

  test("own name overrides the API name", () => {
    const info = MENSA_INFO as Record<string, { name?: string }>;
    const slug = Object.keys(info)[0];
    const before = info[slug].name;
    info[slug].name = "Eigener Name";
    try {
      expect(mensaDisplayName(slug, "API-Name")).toBe("Eigener Name");
    } finally {
      info[slug].name = before;
    }
  });
});
