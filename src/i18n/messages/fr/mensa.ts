import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Ouvert",
    soon: "Ferme à {time}",
    before: "Ouvre à {time}",
    after: "Fermé",
    closed: "Fermé aujourd’hui",
    closedOnDay: "Fermé",
    range: "{from}–{to}",
    until: "jusqu’à {time}",
    moreInfo: "Infos et horaires",
  },
  drawer: {
    description: "Adresse et horaires",
    address: "Adresse",
    hours: "Horaires",
    hotFood: "Plats chauds",
    hotFoodFrom: "à partir de {time}",
    cafebar: "Cafétéria",
    cafebarLocation: {
      groundFloor: "rez-de-chaussée",
      merseburg: "2e étage, Hg/A",
    },
    closed: "fermé",
    today: "Aujourd’hui",
    note: "Ces horaires s’appliquent pendant le semestre. Le Studentenwerk annonce séparément les fermetures, par exemple en été.",
    website: "Page du Studentenwerk",
    maps: "Voir dans Google Maps",
  },
} satisfies Messages["mensa"];
