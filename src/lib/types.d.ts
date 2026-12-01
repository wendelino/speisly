/** Kennung des Builds (astro.config.mjs, `vite.define`) */
declare const __BUILD_ID__: string;

declare type MealFlags = {
  isVegan?: boolean;
  isVeggie?: boolean;
  containsMeat?: boolean;
  containsFish?: boolean;
  notVeggie?: boolean;
  isSmall: boolean;
};

/** Gericht einer Ausgabe (Mensa + Tag) */
declare type Meal = {
  id: string;
  mensaMealId: string;
  /** Gerichtsschlüssel der Ausgabe: welche Bewertungen dazugehören */
  dishKey: string;
  name: string;
  subtitle: string;
  imgPath: string | null;
  ingredients: string[];
  extras: string[];
  priceStud: number;
  priceWork: number;
  priceGuest: number;
  flags: MealFlags;
  /** Durchschnitt der Bewertungen zum Gerichtsschlüssel (null: noch keine) */
  rating?: { value: number; count: number } | null;
  /**
   * Nur außerhalb von Deutsch (src/server/translations/localize.ts):
   * deutscher Originaltext, wenn `name`/`subtitle` übersetzt sind
   */
  original?: { name: string; subtitle: string };
  /** "de": keine Übersetzung, `name`/`subtitle` sind deutsch */
  lang?: "de";
};

declare type Mensa = {
  id: string;
  name: string;
  slug: string;
};
declare type MensaMealGroup = Mensa & {
  meals: Meal[];
};

declare type MealRatingStats = {
  ratingCount: number;
  avgRating: {
    value: number | null;
    value_price: number | null;
    value_quantity: number | null;
    value_taste: number | null;
  };
};

/** Freigegebener Kommentar zu einer Bewertung (ohne Namen, pseudonym) */
declare type MealComment = {
  id: string;
  value: number;
  comment: string;
  updatedAt: Date;
  /** Anzahl „Gefällt mir“ */
  likes: number;
};

/** Durchschnitt und Anzahl einer Gruppe von Bewertungen */
declare type RatingGroup = { value: number; count: number };

/** Bewertungen eines Gerichts nach Mensa und nach Ausgabe */
declare type MealRatingBreakdown = {
  byMensa: (RatingGroup & { mensaName: string })[];
  /** neueste Ausgaben zuerst (begrenzt) */
  byServing: (RatingGroup & { mensaName: string; date: string })[];
  /** Ausgaben mit Bewertungen insgesamt */
  servingCount: number;
};

// biome-ignore lint/style/noNamespace: so erweitert Astro die Locals
declare namespace App {
  // biome-ignore lint/style/useConsistentTypeDefinitions: Declaration Merging braucht ein Interface
  interface Locals {
    /** angemeldeter Admin (src/middleware.ts), nur unter /admin gesetzt */
    admin?: import("@/server/admin-auth").AdminSession;
    /** Sprache der Anfrage und ihre Texte (src/middleware.ts, src/i18n) */
    i18n: import("@/i18n").I18n;
  }
}

// biome-ignore lint/style/useConsistentTypeDefinitions: Declaration Merging braucht ein Interface
interface Window {
  /** Filter-Laufzeit vom Inline-Script (lib/filters/boot.ts), nur auf Speiseplan-Seiten */
  speislyFilters?: import("@/stores/filters").FilterRuntime;
}

/** Von @astrojs/react injizierte Fast-Refresh-Preamble (lib/react-dev-preamble.ts) */
declare module "astro:scripts/before-hydration.js";
