import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Aperto",
    soon: "Chiude alle {time}",
    before: "Apre alle {time}",
    after: "Chiuso",
    closed: "Oggi chiuso",
    closedOnDay: "Chiuso",
    range: "{from}–{to}",
    until: "fino alle {time}",
    moreInfo: "Info e orari",
  },
  drawer: {
    description: "Indirizzo e orari",
    address: "Indirizzo",
    hours: "Orari di apertura",
    hotFood: "Piatti caldi",
    hotFoodFrom: "dalle {time}",
    cafebar: "Caffetteria",
    cafebarLocation: {
      groundFloor: "piano terra",
      merseburg: "2° piano, Hg/A",
    },
    closed: "chiuso",
    today: "Oggi",
    note: "Gli orari valgono durante il semestre. Lo Studentenwerk comunica a parte le chiusure, ad esempio in estate.",
    website: "Pagina dello Studentenwerk",
    maps: "Mostra in Google Maps",
  },
} satisfies Messages["mensa"];
