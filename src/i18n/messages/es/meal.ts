import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices:
      "Precios: estudiantes {student}, personal {staff}, visitantes {guest}.",
    rating: plural({
      one: "Valoración: {avg} de 5 estrellas ({count} valoración).",
      other: "Valoración: {avg} de 5 estrellas ({count} valoraciones).",
    }),
  },
  extras: "Se sirve con",
  original: "Original: {name}",
  tabs: {
    label: "Detalles del plato",
    ratings: "Valoraciones",
    ingredients: "Ingredientes",
    ingredientsShort: "Ingredientes",
    history: "Historial del plato",
    historyShort: "Historial",
    count: plural({ one: "{count} entrada", other: "{count} entradas" }),
  },
  prices: {
    student: "Estudiante",
    staff: "Personal",
    guest: "Visitante",
    none: "sin precio",
  },
  ingredients: {
    empty: "No hay información sobre ingredientes.",
    disclaimer:
      "Información sin garantía. Lo que vale son los carteles del comedor: si tienes alergias o intolerancias y dudas, pregunta allí.",
    moreInfo: "Más sobre aditivos y alérgenos",
  },
  history: {
    empty: "Aún no hay datos de cuándo se ha servido",
    servings: plural({ one: "vez en el menú", other: "veces en el menú" }),
    mensas: plural({ one: "comedor", other: "comedores" }),
    last: "última vez",
    firstServed: "Por primera vez: {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} valoración · {price}",
      other: "· {count} valoraciones · {price}",
    }),
    noRatings: "Aún sin valoraciones · {price}",
  },
} satisfies Messages["meal"];
