import type { mealChange } from "@/lib/db/schema/schema";

// Date range types
export type DateRange = {
  from: string;
  to: string;
};

export type DateInput = string | DateRange;

// Meal data types
type MealAvailability = {
  /**
   * Text an diesem Tag (die API wandelt Name/Untertitel einer ID je Tag ab).
   * Leerer Name: API hat keinen geliefert, der bisherige Text bleibt.
   */
  name: string;
  subtitle: string;
  src_mensaId: string;
  mensaSlug: string;
  mensaName: string;
  date: string;
  ingredients: string[];
  extras: string[];
};

export type MealData = {
  src_id: string;
  /** Text des neuesten Tages mit Namen (leer: an keinem Tag ein Name) */
  name: string;
  subtitle: string;
  imgPath: string | null;
  priceStud: number;
  priceWork: number;
  priceGuest: number;
  availability: MealAvailability[];
};

// Database record types
export type MealRecord = {
  id: string;
  name: string;
  imgPath: string | null;
  priceStud: number;
  priceWork: number;
  priceGuest: number;
  subtitle: string;
};

export type MensaRecord = {
  id: string;
  slug: string;
  name: string;
};

export type MensaMealRecord = {
  id: string;
  mensaId: string;
  mealId: string;
  date: Date;
  name: string;
  subtitle: string;
  /** Gerichtsschlüssel (src/server/dish-key.ts) */
  dishKey: string;
  ingredients: string[];
  extras: string[];
};

export type DataSourceRecord = {
  slug: string;
};

// API types (Meine Mensa API)
type MeineMensaFoodData = {
  id: number;
  name: string;
  name_2: string | null;
  ingredients: string[];
  price_1: number;
  price_2: number;
  price_3: number;
  extra_1: string;
  extra_2: string;
  extra_3: string;
  extra_4: string;
  image_url: string | null;
};

export type MeineMensaResponseMeta = {
  ingredients: Record<string, string>;
  markers: Record<string, string>;
};

export type MeineMensaFoodPlanItem = {
  id: number;
  date: string;
  counter_id: number;
  location_id: number;
  is_sprint: boolean;
  food: MeineMensaFoodData;
};

export type MeineMensaResponse = {
  data: MeineMensaFoodPlanItem[];
  meta: MeineMensaResponseMeta;
};

export type Location = {
  id: number;
  name: string;
};

// Function parameter types
export type GetMealDataParams = {
  date: DateInput;
};

export type GetExistingMensaMealsParams = {
  date: DateInput;
};

// Function return types
export type GetMealDataResult = {
  data: MealData[];
  /**
   * Tage (`YYYY-MM-DD`), für die die API überhaupt Einträge geliefert hat
   * (vor allen Filtern). Nur an diesen Tagen darf der Sync Ausgaben entfernen.
   */
  dates: string[];
};

/**
 * Eine geänderte Eigenschaft eines Gerichts oder einer Ausgabe (Zeile in
 * `meal_change`)
 */
export type MealFieldChange = Pick<
  typeof mealChange.$inferInsert,
  "field" | "prev" | "next"
>;

// Constants
export const MEAL_SRC_ID_MAPPINGS: Record<number, string> = {
  835: "apfel_strudel",
  1883: "apfel_strudel",
  1522: "pp_burger",
  1492: "pp_burger",
  1614: "k_suppe",
  1641: "k_suppe",
} as const;
/**
 * Einzige Datenquelle; die Zeile in `data_source` legt die Migration 0006 an
 * (Fremdschlüssel von `meal`)
 */
export const DATA_SOURCE_SLUG = "meine-mensa-api" as const;
