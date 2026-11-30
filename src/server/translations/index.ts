import { AI_TRANSLATE_MODEL } from "astro:env/server";
import type { AiConfig } from "../ai-chat";
import { aiConfig } from "../pipeline/dish/ai";
import { createTranslate, type Translate } from "./ai";

/**
 * Übersetzung der Gerichtstexte (docs/gerichte-uebersetzen.md): derselbe
 * KI-Zugang wie die Zuordnung, Modell `AI_TRANSLATE_MODEL` (sonst
 * `AI_MODEL`). Null, wenn keine KI eingerichtet ist.
 */
export const translateConfig: AiConfig | null = aiConfig
  ? { ...aiConfig, model: AI_TRANSLATE_MODEL || aiConfig.model }
  : null;

export const translate: Translate | null = translateConfig
  ? createTranslate(translateConfig)
  : null;
