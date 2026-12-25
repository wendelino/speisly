import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Abierto",
    soon: "Cierra a las {time}",
    before: "Abre a las {time}",
    after: "Cerrado",
    closed: "Hoy cerrado",
    closedOnDay: "Cerrado",
    range: "{from}–{to}",
    until: "hasta las {time}",
    moreInfo: "Información y horarios",
  },
  drawer: {
    description: "Dirección y horarios",
    address: "Dirección",
    hours: "Horarios",
    hotFood: "Platos calientes",
    hotFoodFrom: "desde las {time}",
    cafebar: "Cafetería",
    cafebarLocation: {
      groundFloor: "planta baja",
      merseburg: "2.ª planta, Hg/A",
    },
    closed: "cerrado",
    today: "Hoy",
    note: "Los horarios rigen durante el semestre. El Studentenwerk anuncia por separado los cierres, por ejemplo en verano.",
    website: "Página del Studentenwerk",
    maps: "Ver en Google Maps",
  },
} satisfies Messages["mensa"];
