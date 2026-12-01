import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices: "Prezzi: studenti {student}, personale {staff}, ospiti {guest}.",
    rating: plural({
      one: "Valutazione: {avg} su 5 stelle ({count} valutazione).",
      other: "Valutazione: {avg} su 5 stelle ({count} valutazioni).",
    }),
  },
  extras: "In più",
  original: "Originale: {name}",
  tabs: {
    label: "Dettagli del piatto",
    ratings: "Valutazioni",
    ingredients: "Ingredienti",
    ingredientsShort: "Ingredienti",
    history: "Storico in menù",
    historyShort: "Storico",
    count: plural({ one: "{count} voce", other: "{count} voci" }),
  },
  prices: {
    student: "Studenti",
    staff: "Personale",
    guest: "Ospiti",
    none: "nessun prezzo indicato",
  },
  ingredients: {
    empty: "Nessuna indicazione sugli ingredienti.",
    disclaimer:
      "Informazioni senza garanzia. Fanno fede gli avvisi esposti in mensa: in caso di allergie o intolleranze, nel dubbio chiedi sul posto.",
    moreInfo: "Di più su additivi e allergeni",
  },
  history: {
    empty: "Ancora nessun dato sulle proposte",
    servings: plural({ one: "volta", other: "volte" }),
    mensas: plural({ one: "mensa", other: "mense" }),
    last: "ultima volta",
    firstServed: "La prima volta il {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} valutazione · {price}",
      other: "· {count} valutazioni · {price}",
    }),
    noRatings: "Ancora nessuna valutazione · {price}",
  },
} satisfies Messages["meal"];
