import { AI_TRANSLATE_MODEL } from "astro:env/server";
import type { AiConfig } from "../ai-chat";
import { aiConfig } from "../pipeline/dish/ai";
import { createTranslate, type Translate } from "./ai";

/**
 * Übersetzung der Gerichtstexte (docs/gerichte-uebersetzen.md): derselbe
 * KI-Zugang wie die Zuordnung, eigenes Modell `AI_TRANSLATE_MODEL`
 * (Default `google/gemma-4-31B-it`). Null, wenn keine KI eingerichtet ist.
 */
export const translateConfig: AiConfig | null = aiConfig
  ? { ...aiConfig, model: AI_TRANSLATE_MODEL }
  : null;

export const translate: Translate | null = translateConfig
  ? createTranslate(translateConfig)
  : null;
