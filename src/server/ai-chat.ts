/**
 * Aufruf einer OpenAI-kompatiblen Chat-API (`POST …/chat/completions`) mit
 * strukturierter Antwort. Gemeinsam für die Zuordnung von Gerichtstexten
 * (pipeline/dish/ai.ts) und die Übersetzungen (translations/ai.ts).
 *
 * Bewusst ohne `astro:env`: Das Script `scripts/translate-dishes.ts` nutzt
 * das Modul auch außerhalb von Astro. Den Zugang aus der Umgebung baut
 * `aiConfig` in pipeline/dish/ai.ts.
 */

export type AiConfig = {
  url: string;
  token: string;
  model: string;
  /** zum Testen austauschbar */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
};

const TRAILING_SLASHES = /\/+$/;

/** `AI_API_URL` als Basis (`…/v1`) oder schon mit `/chat/completions` */
export function completionsUrl(url: string): string {
  const base = url.replace(TRAILING_SLASHES, "");
  return base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
}

/**
 * Ein Aufruf mit `temperature: 0`; liefert den Text der ersten Antwort.
 * Wirft bei HTTP-Fehler oder Timeout.
 */
export async function chatCompletion(
  { url, token, model, fetch: fetchImpl = fetch }: AiConfig,
  {
    system,
    user,
    responseFormat,
    timeoutMs,
  }: {
    system: string;
    user: string;
    responseFormat: unknown;
    timeoutMs: number;
  }
): Promise<string> {
  const response = await fetchImpl(completionsUrl(url), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: responseFormat,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`AI API ${response.status}: ${await response.text()}`);
  }
  const body = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return body.choices?.[0]?.message?.content ?? "";
}

/** Das JSON-Objekt in einer Antwort (Modelle setzen gern Text davor) */
export function parseJsonObject(content: string): unknown {
  return JSON.parse(
    content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1)
  );
}
