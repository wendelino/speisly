import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Mañana hay uno de tus favoritos",
      other: "Mañana hay {count} de tus favoritos",
    }),
    titleOnDay: plural({
      one: "El {weekday} hay uno de tus favoritos",
      other: "El {weekday} hay {count} de tus favoritos",
    }),
    body: "«{name}» ({mensen})",
    bodyAndOne: "«{name}» ({mensen}) y «{other}»",
    bodyAndMore: plural({
      one: "«{name}» ({mensen}) y {count} favorito más",
      other: "«{name}» ({mensen}) y {count} favoritos más",
    }),
  },
} satisfies Messages["push"];
