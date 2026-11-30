import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Your favourite is on the menu tomorrow",
      other: "{count} of your favourites are on the menu tomorrow",
    }),
    titleOnDay: plural({
      one: "Your favourite is on the menu on {weekday}",
      other: "{count} of your favourites are on the menu on {weekday}",
    }),
    body: "“{name}” ({mensen})",
    bodyAndOne: "“{name}” ({mensen}) and “{other}”",
    bodyAndMore: plural({
      other: "“{name}” ({mensen}) and {count} more favourites",
    }),
  },
} satisfies Messages["push"];
