import { AI_API_TOKEN, AI_API_URL, AI_MODEL } from "astro:env/server";
import type { AiConfig } from "./ai-chat";

/**
 * KI-Zugang aus der Umgebung für die Zuordnung (pipeline/dish/ai.ts); die
 * Übersetzung nutzt ihn mit eigenem Modell (translations/index.ts). Null,
 * wenn `AI_API_URL` oder `AI_API_TOKEN` fehlt.
 */
export const aiConfig: AiConfig | null =
  AI_API_URL && AI_API_TOKEN
    ? { url: AI_API_URL, token: AI_API_TOKEN, model: AI_MODEL }
    : null;
