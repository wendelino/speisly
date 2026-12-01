import { describe, expect, test } from "bun:test";
import {
  buildPrompt,
  createTranslate,
  parseTranslations,
  rejectReason,
  responseFormat,
} from "./ai";
import { dishHash } from "./localize";
import { dishSource, extraSource, hashOf } from "./text";

const SOUP = dishSource("Soljanka [15]", "dazu Brötchen");
const FRIES = extraSource("Pommes frites");

const HEX_64 = /^[0-9a-f]{64}$/;

const answer = (entries: unknown[]) => JSON.stringify({ t: entries });

describe("hashOf", () => {
  // gespeicherte Übersetzungen hängen an diesen Werten
  test("stable sha256 over kind, name and subtitle", () => {
    const soup = dishSource("Soljanka", "dazu Brötchen");
    expect(hashOf(soup)).toBe(
      "e8af74ef80e47468be84b359aebd9f0fac3de0766aff95514a3927d2cfec524c"
    );
    expect(dishHash(soup)).toBe(hashOf(soup));
    expect(hashOf(extraSource("Pommes frites"))).toBe(
      "c4a32437dc86ca8fea133889bfaf39bb2ca8bff76a885b05327e5cda0fe6ea4c"
    );
    expect(hashOf(dishSource("Soljanka", ""))).toMatch(HEX_64);
    // Name und Untertitel sind getrennt: kein Zusammenfallen beim Verschieben
    expect(hashOf(dishSource("a b", ""))).not.toBe(
      hashOf(dishSource("a", "b"))
    );
    expect(hashOf(dishSource("Pommes", ""))).not.toBe(
      hashOf(extraSource("Pommes"))
    );
  });
});

describe("buildPrompt", () => {
  test("numbers the texts and names the languages", () => {
    expect(JSON.parse(buildPrompt([SOUP, FRIES], ["en", "ar"]))).toEqual({
      sprachen: { en: "Englisch (britisch)", ar: "Hocharabisch" },
      texte: [
        { id: "1", name: "Soljanka [15]", untertitel: "dazu Brötchen" },
        { id: "2", name: "Pommes frites", untertitel: "" },
      ],
    });
  });

  test("schema requires every requested language", () => {
    const schema = responseFormat(["en", "zh"]).json_schema.schema;
    expect(schema.properties.t.items.required).toEqual(["id", "en", "zh"]);
  });
});

describe("rejectReason", () => {
  test("accepts a plain translation", () => {
    expect(
      rejectReason(SOUP, "en", {
        name: "Solyanka [15]",
        subtitle: "with a bread roll",
      })
    ).toBeNull();
  });

  test("lost bracket codes", () => {
    expect(
      rejectReason(SOUP, "en", { name: "Solyanka", subtitle: "with a roll" })
    ).toBe("lost [15]");
  });

  test("empty or too long", () => {
    expect(rejectReason(FRIES, "en", { name: " ", subtitle: "" })).toBe(
      "empty name"
    );
    expect(
      rejectReason(FRIES, "en", { name: "x".repeat(256), subtitle: "" })
    ).toBe("too long");
  });

  test("own script required, other scripts rejected", () => {
    expect(
      rejectReason(FRIES, "ar", { name: "French fries", subtitle: "" })
    ).toBe("wrong script");
    expect(
      rejectReason(FRIES, "zh", { name: "薯条", subtitle: "" })
    ).toBeNull();
    expect(
      rejectReason(FRIES, "uk", { name: "Картопля фрі", subtitle: "" })
    ).toBeNull();
    expect(
      rejectReason(FRIES, "ar", { name: "بطاطس ратат", subtitle: "" })
    ).toBe("mixed script (Cyrillic)");
    expect(
      rejectReason(FRIES, "en", { name: "Fries 薯条", subtitle: "" })
    ).toBe("mixed script (Han)");
  });

  test("left-over lowercase latin words in ar/zh/uk, acronyms are fine", () => {
    expect(rejectReason(FRIES, "ar", { name: "صلصة plum", subtitle: "" })).toBe(
      "latin word left"
    );
    expect(
      rejectReason(FRIES, "zh", { name: "BBQ牛肉汉堡", subtitle: "" })
    ).toBeNull();
  });
});

describe("parseTranslations", () => {
  test("rows for valid entries, rejected for missing or invalid ones", () => {
    const result = parseTranslations(
      `Antwort: ${answer([
        {
          id: "1",
          en: { name: "Solyanka [15]", subtitle: "with a bread roll" },
          ar: { name: "Solyanka", subtitle: "" },
        },
        { id: "2", en: { name: " Fries ", subtitle: "should vanish" } },
      ])}`,
      [SOUP, FRIES],
      ["en", "ar"],
      "test-model"
    );
    expect(result.rows).toEqual([
      {
        sourceHash: hashOf(SOUP),
        locale: "en",
        kind: "dish",
        name: "Solyanka [15]",
        subtitle: "with a bread roll",
        model: "test-model",
      },
      {
        sourceHash: hashOf(FRIES),
        locale: "en",
        kind: "extra",
        name: "Fries",
        // ohne Untertitel im Original keiner in der Übersetzung
        subtitle: "",
        model: "test-model",
      },
    ]);
    expect(
      result.rejected.map((r) => [r.text.name, r.locale, r.reason])
    ).toEqual([
      ["Soljanka [15]", "ar", "lost [15]"],
      ["Pommes frites", "ar", "missing"],
    ]);
  });

  test("throws without JSON", () => {
    expect(() => parseTranslations("nope", [SOUP], ["en"], "m")).toThrow();
    expect(() => parseTranslations('{"x":1}', [SOUP], ["en"], "m")).toThrow();
  });
});

describe("createTranslate", () => {
  test("one request with model, prompt and schema", async () => {
    const requests: { url: string; init: RequestInit }[] = [];
    const translate = createTranslate({
      url: "https://ai.example.test/v1",
      token: "secret",
      model: "translate-model",
      fetch: (url, init) => {
        requests.push({ url, init });
        return Promise.resolve(
          Response.json({
            choices: [
              {
                message: {
                  content: answer([
                    { id: "1", en: { name: "Fries", subtitle: "" } },
                  ]),
                },
              },
            ],
          })
        );
      },
    });
    const { rows, rejected } = await translate([FRIES], ["en"]);
    expect(rows.map((row) => [row.name, row.model])).toEqual([
      ["Fries", "translate-model"],
    ]);
    expect(rejected).toEqual([]);
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe("https://ai.example.test/v1/chat/completions");
    const body = JSON.parse(String(requests[0].init.body));
    expect(body).toMatchObject({ model: "translate-model", temperature: 0 });
    expect(body.response_format.json_schema.name).toBe("uebersetzungen");
  });

  test("throws on HTTP errors", async () => {
    const translate = createTranslate({
      url: "https://ai.example.test/v1",
      token: "t",
      model: "m",
      fetch: () => Promise.resolve(new Response("down", { status: 503 })),
    });
    await expect(translate([FRIES], ["en"])).rejects.toThrow("503");
  });
});
