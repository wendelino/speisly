import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "€{price}",
  noPrice: "–",
  description: {
    prices: "Prices: students {student}, staff {staff}, guests {guest}.",
    rating: plural({
      one: "Rating: {avg} out of 5 stars ({count} rating).",
      other: "Rating: {avg} out of 5 stars ({count} ratings).",
    }),
  },
  extras: "Served with",
  original: "Original: {name}",
  tabs: {
    label: "Dish details",
    ratings: "Ratings",
    ingredients: "Ingredients",
    ingredientsShort: "Ingredients",
    history: "Serving history",
    historyShort: "History",
    count: plural({ one: "{count} entry", other: "{count} entries" }),
  },
  prices: {
    student: "Student",
    staff: "Staff",
    guest: "Guest",
    none: "no price given",
  },
  ingredients: {
    empty: "No information on ingredients.",
    disclaimer:
      "Information without guarantee. The notices displayed in the canteen are binding – if you have allergies or intolerances and are unsure, ask on site.",
    moreInfo: "More about additives and allergens",
  },
  history: {
    empty: "No serving data yet",
    servings: plural({ one: "Time served", other: "Times served" }),
    mensas: plural({ one: "Canteen", other: "Canteens" }),
    last: "last served",
    firstServed: "First served on {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} rating · {price}",
      other: "· {count} ratings · {price}",
    }),
    noRatings: "No ratings yet · {price}",
  },
} satisfies Messages["meal"];
