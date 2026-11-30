import type { Locale } from "../locales";
import type { Messages } from "../types";
import ar from "./ar";
import de from "./de";
import en from "./en";
import es from "./es";
import fr from "./fr";
import it from "./it";
import tr from "./tr";
import uk from "./uk";
import zh from "./zh";

/** Alle Wörterbücher (nur auf dem Server, der Browser bekommt Auszüge) */
export const MESSAGES: Record<Locale, Messages> = {
  de,
  en,
  es,
  fr,
  it,
  tr,
  uk,
  ar,
  zh,
};
