import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Ton favori est au menu demain",
      other: "{count} de tes favoris sont au menu demain",
    }),
    titleOnDay: plural({
      one: "Ton favori est au menu {weekday}",
      other: "{count} de tes favoris sont au menu {weekday}",
    }),
    body: "« {name} » ({mensen})",
    bodyAndOne: "« {name} » ({mensen}) et « {other} »",
    bodyAndMore: plural({
      other: "« {name} » ({mensen}) et {count} autres favoris",
    }),
  },
} satisfies Messages["push"];
