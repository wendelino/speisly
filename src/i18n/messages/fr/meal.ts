import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices: "Prix : étudiants {student}, personnel {staff}, invités {guest}.",
    rating: plural({
      one: "Note : {avg} sur 5 étoiles ({count} avis).",
      other: "Note : {avg} sur 5 étoiles ({count} avis).",
    }),
  },
  extras: "Servi avec",
  original: "Original : {name}",
  tabs: {
    label: "Détails du plat",
    ratings: "Avis",
    ingredients: "Ingrédients",
    ingredientsShort: "Ingrédients",
    history: "Historique de l’offre",
    historyShort: "Historique",
    count: plural({ one: "{count} entrée", other: "{count} entrées" }),
  },
  prices: {
    student: "Étudiant",
    staff: "Personnel",
    guest: "Invité",
    none: "aucun prix indiqué",
  },
  ingredients: {
    empty: "Aucune information sur les ingrédients.",
    disclaimer:
      "Informations sans garantie. Seuls les affichages à la cantine font foi : en cas d’allergie ou d’intolérance, renseigne-toi sur place si tu as un doute.",
    moreInfo: "En savoir plus sur les additifs et les allergènes",
  },
  history: {
    empty: "Pas encore de données sur ce plat",
    servings: plural({ one: "fois au menu", other: "fois au menu" }),
    mensas: plural({ one: "cantine", other: "cantines" }),
    last: "dernière fois",
    firstServed: "Servi pour la première fois le {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} avis · {price}",
      other: "· {count} avis · {price}",
    }),
    noRatings: "Pas encore d’avis · {price}",
  },
} satisfies Messages["meal"];
