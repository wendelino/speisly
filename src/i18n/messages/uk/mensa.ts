import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Відчинено",
    soon: "Зачиняється о {time}",
    before: "Відчиняється о {time}",
    after: "Зачинено",
    closed: "Сьогодні зачинено",
    closedOnDay: "Зачинено",
    range: "{from}–{to}",
    until: "до {time}",
    moreInfo: "Інформація та години роботи",
  },
  drawer: {
    description: "Адреса та години роботи",
    address: "Адреса",
    hours: "Години роботи",
    hotFood: "Гарячі страви",
    hotFoodFrom: "з {time}",
    cafebar: "Кафе-бар",
    cafebarLocation: {
      groundFloor: "перший поверх",
      merseburg: "третій поверх, Hg/A",
    },
    closed: "зачинено",
    today: "Сьогодні",
    note: "Години діють під час семестру. Про закриття, наприклад улітку, Studentenwerk повідомляє окремо.",
    website: "Сторінка Studentenwerk",
    maps: "Показати в Google Maps",
  },
} satisfies Messages["mensa"];
