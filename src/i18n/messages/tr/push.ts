import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Yarın favorin menüde",
      other: "Yarın {count} favorin menüde",
    }),
    titleOnDay: plural({
      one: "{weekday} günü favorin menüde",
      other: "{weekday} günü {count} favorin menüde",
    }),
    body: "“{name}” ({mensen})",
    bodyAndOne: "“{name}” ({mensen}) ve “{other}”",
    bodyAndMore: plural({
      other: "“{name}” ({mensen}) ve {count} favori daha",
    }),
  },
} satisfies Messages["push"];
