import type { Plural } from "./format";
import type de from "./messages/de";

/**
 * Form aller Wörterbücher: die des deutschen, mit `string` statt konkreter
 * Texte. Andere Sprachen schreiben `satisfies Messages[…]` und bekommen so
 * fehlende oder überzählige Einträge als Typfehler.
 */
type Widen<T> = T extends string
  ? string
  : T extends Plural
    ? Plural
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof de>;
