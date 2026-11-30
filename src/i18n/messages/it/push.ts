import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Domani c’è il tuo preferito",
      other: "Domani ci sono {count} dei tuoi preferiti",
    }),
    titleOnDay: plural({
      one: "Il tuo preferito è in menù {weekday}",
      other: "{count} dei tuoi preferiti sono in menù {weekday}",
    }),
    body: "“{name}” ({mensen})",
    bodyAndOne: "“{name}” ({mensen}) e “{other}”",
    bodyAndMore: plural({
      other: "“{name}” ({mensen}) e altri {count} preferiti",
    }),
  },
} satisfies Messages["push"];
