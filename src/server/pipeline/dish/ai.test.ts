import { describe, expect, test } from "bun:test";
import { completionsUrl } from "../../ai-chat";
import { createAiJudge, parseAnswers, testAi } from "./ai";
import type { OpenCase } from "./match";
import { dishTextOf } from "./text";

function openCase(id: string, name: string, candidates: string[]): OpenCase {
  return {
    id,
    text: dishTextOf({ mealId: "1", name, subtitle: "" }),
    candidates: candidates.map((label, i) => ({
      ...dishTextOf({ mealId: "1", name: label, subtitle: "" }),
      dishKey: `K${i + 1}`,
      similarity: 0.8,
    })),
  };
}

const CASES = [
  openCase("a", "Pilzragout mit Spätzle", ["Waldpilzragout mit Spätzle"]),
  openCase("b", "Pasta Napoli", ["Spaghetti Napoli", "Spaghetti Bolognese"]),
];

describe("completionsUrl", () => {
  test("base URL or full endpoint", () => {
    expect(completionsUrl("https://ai.example.test/v1/")).toBe(
      "https://ai.example.test/v1/chat/completions"
    );
    expect(completionsUrl("https://ai.example.test/v1/chat/completions")).toBe(
      "https://ai.example.test/v1/chat/completions"
    );
  });
});

describe("parseAnswers", () => {
  test("maps case and candidate numbers back to keys", () => {
    const answers = parseAnswers(
      'Hier: {"antworten":[{"id":"1","kandidat":1},{"id":"2","kandidat":null}]}',
      CASES
    );
    expect([...answers]).toEqual([
      ["a", "K1"],
      ["b", null],
    ]);
  });

  test("skips unknown cases, unknown candidates count as different", () => {
    const answers = parseAnswers(
      '{"antworten":[{"id":"7","kandidat":1},{"id":"2","kandidat":5}]}',
      CASES
    );
    expect([...answers]).toEqual([["b", null]]);
  });

  test("throws without JSON", () => {
    expect(() => parseAnswers("keine Ahnung", CASES)).toThrow();
  });
});

describe("createAiJudge", () => {
  test("one request with model, token and the cases", async () => {
    const requests: { url: string; init: RequestInit }[] = [];
    const judge = createAiJudge({
      url: "https://ai.example.test/v1",
      token: "secret",
      model: "mistralai/Mistral-Small-4-119B-2603",
      fetch: (url: string, init: RequestInit) => {
        requests.push({ url, init });
        return Promise.resolve(
          Response.json({
            choices: [
              {
                message: {
                  content:
                    '{"antworten":[{"id":"1","kandidat":1},{"id":"2","kandidat":null}]}',
                },
              },
            ],
          })
        );
      },
    });

    const answers = await judge(CASES);
    expect([...answers]).toEqual([
      ["a", "K1"],
      ["b", null],
    ]);
    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe("https://ai.example.test/v1/chat/completions");
    expect(
      (requests[0].init.headers as Record<string, string>).Authorization
    ).toBe("Bearer secret");
    const body = JSON.parse(String(requests[0].init.body));
    expect(body).toMatchObject({
      model: "mistralai/Mistral-Small-4-119B-2603",
      temperature: 0,
    });
    expect(JSON.parse(body.messages[1].content)).toEqual({
      faelle: [
        {
          id: "1",
          neu: "Pilzragout mit Spätzle",
          kandidaten: [{ nummer: 1, text: "Waldpilzragout mit Spätzle" }],
        },
        {
          id: "2",
          neu: "Pasta Napoli",
          kandidaten: [
            { nummer: 1, text: "Spaghetti Napoli" },
            { nummer: 2, text: "Spaghetti Bolognese" },
          ],
        },
      ],
    });
  });

  test("an error leaves the cases unanswered (they become new dishes)", async () => {
    const judge = createAiJudge({
      url: "https://ai.example.test/v1",
      token: "secret",
      model: "m",
      fetch: () => Promise.resolve(new Response("down", { status: 503 })),
    });
    expect((await judge(CASES)).size).toBe(0);
  });
});

describe("testAi", () => {
  const reply =
    (content: string, status = 200) =>
    async () =>
      new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
        status,
      });
  const config = { url: "https://ai.example.test/v1", token: "t", model: "m" };

  test("ok and expected when the model picks the matching candidate", async () => {
    const result = await testAi({
      ...config,
      fetch: reply('{"antworten":[{"id":"1","kandidat":1}]}'),
    });
    expect(result).toMatchObject({ ok: true, model: "m", expected: true });
  });

  test("ok but not expected on a wrong decision", async () => {
    const result = await testAi({
      ...config,
      fetch: reply('{"antworten":[{"id":"1","kandidat":null}]}'),
    });
    expect(result).toMatchObject({ ok: true, expected: false });
  });

  test("error on HTTP failure", async () => {
    const result = await testAi({
      ...config,
      fetch: async () => new Response("bad token", { status: 401 }),
    });
    expect(result).toMatchObject({ ok: false, error: "AI API 401: bad token" });
  });
});
