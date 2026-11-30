import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      zero: "لا أطباق مفضّلة غدًا",
      one: "طبقك المفضّل متوفر غدًا",
      two: "اثنان من أطباقك المفضّلة متوفران غدًا",
      few: "{count} من أطباقك المفضّلة متوفرة غدًا",
      many: "{count} من أطباقك المفضّلة متوفرة غدًا",
      other: "{count} من أطباقك المفضّلة متوفرة غدًا",
    }),
    titleOnDay: plural({
      zero: "لا أطباق مفضّلة يوم {weekday}",
      one: "طبقك المفضّل متوفر يوم {weekday}",
      two: "اثنان من أطباقك المفضّلة متوفران يوم {weekday}",
      few: "{count} من أطباقك المفضّلة متوفرة يوم {weekday}",
      many: "{count} من أطباقك المفضّلة متوفرة يوم {weekday}",
      other: "{count} من أطباقك المفضّلة متوفرة يوم {weekday}",
    }),
    body: "«{name}» ({mensen})",
    bodyAndOne: "«{name}» ({mensen}) و«{other}»",
    bodyAndMore: plural({
      zero: "«{name}» ({mensen})",
      one: "«{name}» ({mensen}) وطبق مفضّل آخر",
      two: "«{name}» ({mensen}) وطبقان مفضّلان آخران",
      few: "«{name}» ({mensen}) و{count} أطباق مفضّلة أخرى",
      many: "«{name}» ({mensen}) و{count} طبقًا مفضّلًا آخر",
      other: "«{name}» ({mensen}) و{count} طبق مفضّل آخر",
    }),
  },
} satisfies Messages["push"];
