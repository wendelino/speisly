import { MEINE_MENSA_API_URL } from "astro:env/server";
import { toIsoDay } from "@/lib/dates";
import { logError } from "../log";
import { cleanDishText, cleanExtras } from "./dish/text";
import type {
  DateRange,
  GetMealDataResult,
  Location,
  MealData,
  MeineMensaFoodPlanItem,
  MeineMensaResponse,
  MeineMensaResponseMeta,
} from "./types";
import { fetchJson, normalizeSrcId, toSlug } from "./utils";

const MAX_FOOD_PLANS = 999;
/**
 * Standorte der API, die keine Mensen im Sinne von Speisly sind. 16 (Mensa
 * Merseburg) ist seit November 2026 dabei.
 */
const EXCLUDED_LOCATION_IDS = new Set([7, 8, 13, 22]);
/** MEINE_MENSA_API_URL (Default in env-schema.mjs), ohne „/“ am Ende */
const API_URL = MEINE_MENSA_API_URL.replace(/\/+$/, "");

/** Spaltenlänge von Name und Untertitel; ein längerer Text bräche den Sync ab */
const MAX_TEXT = 255;

/** Zutaten- und Kennzeichnungs-Codes mit Klartext (`A:Gluten`) */
function transformIngredients(
  ingredients: string[],
  meta: MeineMensaResponseMeta
): string[] {
  return ingredients.map(
    (ingredient) =>
      `${ingredient}:${meta.ingredients[ingredient] ?? meta.markers[ingredient] ?? "Unbekannt"}`
  );
}

/**
 * Name bereinigt (`cleanDishText`); ohne Inhalt (null, leer, nur
 * Leerzeichen oder nur Kennzeichnung) gilt er als nicht geliefert
 */
function nameOf(food: MeineMensaFoodPlanItem["food"]): string {
  const name = cleanDishText(food.name ?? "");
  return name.trim() ? name.slice(0, MAX_TEXT) : "";
}

/** Untertitel bereinigt (`cleanDishText`) */
function subtitleOf(food: MeineMensaFoodPlanItem["food"]): string {
  return cleanDishText(food.name_2 ?? "").slice(0, MAX_TEXT);
}

/**
 * Text des Gerichts: der des neuesten Tages mit Namen (Tag gleich: die
 * zuerst gelieferte Ausgabe); undefined ohne solchen Tag
 */
function latestText(availability: MealData["availability"]) {
  let latest: MealData["availability"][number] | undefined;
  for (const avail of availability) {
    if (avail.name && (!latest || avail.date > latest.date)) {
      latest = avail;
    }
  }
  return latest && { name: latest.name, subtitle: latest.subtitle };
}

/** Ausgabe (Mensa und Tag) zum Gericht hinzufügen */
function addAvailabilityToMeal(
  mealData: MealData,
  item: MeineMensaFoodPlanItem,
  locations: Location[],
  meta: MeineMensaResponseMeta
) {
  if (EXCLUDED_LOCATION_IDS.has(item.location_id)) {
    return;
  }
  const mensaInfo = locations.find(
    (location) => location.id === item.location_id
  );

  if (!mensaInfo) {
    const { food: _unused, ...rest } = item;
    logError({
      message: "Mensa not found",
      ctx: rest,
      source: "sync",
    });
    return;
  }

  const { food } = item;
  mealData.availability.push({
    name: nameOf(food),
    subtitle: subtitleOf(food),
    date: item.date,
    src_mensaId: String(mensaInfo.id),
    mensaSlug: toSlug(mensaInfo.name),
    mensaName: mensaInfo.name,
    ingredients: transformIngredients(food.ingredients, meta),
    extras: cleanExtras(
      [food.extra_1, food.extra_2, food.extra_3, food.extra_4].filter(
        (extra): extra is string => Boolean(extra)
      )
    ),
  });
}

/**
 * API-Antwort in `MealData` umformen: ein Eintrag je Gericht (API-ID) mit
 * allen Ausgaben
 */
function toMealData(
  foodPlans: MeineMensaResponse,
  locations: Location[]
): MealData[] {
  const mealMap = new Map<number, MealData>();

  for (const item of foodPlans.data) {
    const { food } = item;
    let mealData = mealMap.get(food.id);
    if (!mealData) {
      // Name und Untertitel ersetzt unten der Text des neuesten Tages
      mealData = {
        src_id: normalizeSrcId(food.id),
        name: nameOf(food),
        subtitle: subtitleOf(food),
        imgPath: food.image_url,
        priceStud: food.price_1,
        priceWork: food.price_2,
        priceGuest: food.price_3,
        availability: [],
      };
      mealMap.set(food.id, mealData);
    }
    addAvailabilityToMeal(mealData, item, locations, foodPlans.meta);
  }

  const meals = Array.from(mealMap.values());
  for (const mealData of meals) {
    const text = latestText(mealData.availability);
    if (text) {
      Object.assign(mealData, text);
    }
  }
  return meals;
}

/**
 * Speiseplan im Zeitraum von der meine-mensa-API. Leere und verdächtig große
 * Antworten (> MAX_FOOD_PLANS) ergeben keine Daten.
 */
export default async function getMealData({
  from: dateFrom,
  to: dateTo,
}: DateRange): Promise<GetMealDataResult> {
  const params = new URLSearchParams({ date_from: dateFrom, date_to: dateTo });
  const foodPlans = await fetchJson<MeineMensaResponse>(
    `${API_URL}/food_plans?${params}`
  );
  const count = foodPlans.data.length;
  if (count === 0 || count > MAX_FOOD_PLANS) {
    if (count > MAX_FOOD_PLANS) {
      logError({
        message: "Too many food plans found",
        ctx: { dateFrom, dateTo, count },
        source: "sync",
      });
    }
    return { data: [], dates: [] };
  }

  const locations = await fetchJson<Location[]>(`${API_URL}/locations`);
  // die API liefert keinen Standort zu ID 20, verwendet sie aber
  locations.push({ id: 20, name: "unbekannt" });
  const meals = toMealData(foodPlans, locations);

  // Tage mit Ausgaben an einem unbekannten Standort sind unvollständig: Sie
  // fehlen in `dates`, damit der Sync dort nichts entfernt (./plan.ts)
  const known = new Set([
    ...EXCLUDED_LOCATION_IDS,
    ...locations.map((location) => location.id),
  ]);
  const dates = new Set<string>();
  const incomplete = new Set<string>();
  for (const item of foodPlans.data) {
    const day = toIsoDay(new Date(item.date));
    (known.has(item.location_id) ? dates : incomplete).add(day);
  }
  return {
    data: meals,
    dates: [...dates].filter((day) => !incomplete.has(day)).sort(),
  };
}
