import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({
      one: "Завтра в меню твоя улюблена страва",
      few: "Завтра в меню {count} твої улюблені страви",
      many: "Завтра в меню {count} твоїх улюблених страв",
      other: "Завтра в меню {count} твоєї улюбленої страви",
    }),
    titleOnDay: plural({
      one: "Твоя улюблена страва в меню: {weekday}",
      few: "{count} твої улюблені страви в меню: {weekday}",
      many: "{count} твоїх улюблених страв у меню: {weekday}",
      other: "{count} твоєї улюбленої страви в меню: {weekday}",
    }),
    body: "«{name}» ({mensen})",
    bodyAndOne: "«{name}» ({mensen}) і «{other}»",
    bodyAndMore: plural({
      one: "«{name}» ({mensen}) і ще {count} улюблена страва",
      few: "«{name}» ({mensen}) і ще {count} улюблені страви",
      many: "«{name}» ({mensen}) і ще {count} улюблених страв",
      other: "«{name}» ({mensen}) і ще {count} улюбленої страви",
    }),
  },
} satisfies Messages["push"];
