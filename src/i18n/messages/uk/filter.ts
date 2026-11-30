import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Фільтр",
    removeMensen: "Прибрати фільтр їдалень",
    removeAllergens: "Прибрати фільтр алергенів",
    removeDiet: "Прибрати фільтр «{diet}»",
    onlyDiet: "Лише: {diet}",
    mensaChip: plural({
      one: "{count} їдальня",
      few: "{count} їдальні",
      many: "{count} їдалень",
      other: "{count} їдальні",
    }),
    allergenChip: plural({
      one: "Без {count} алергену",
      few: "Без {count} алергенів",
      many: "Без {count} алергенів",
      other: "Без {count} алергену",
    }),
  },
  dialog: {
    title: "Фільтр",
    description: "Обери харчування, алергени, сортування й улюблені їдальні.",
    diet: "Харчування",
    dietAll: "Усе",
    sort: "Сортування",
    sorts: {
      default: "Стандартно",
      priceAsc: "Спершу дешевші",
      priceDesc: "Спершу дорожчі",
      rating: "Найкраща оцінка",
    },
    allergens: {
      title: "Приховати алергени",
      none: "Нічого не приховано",
      without: "Без: {list}",
      separator: ", ",
      disclaimer:
        "Страви з будь-яким із вибраних алергенів зникають із меню. Дані надає Studentenwerk Halle, без гарантії: фільтр нічого не гарантує. Якщо сумніваєшся, перепитай у їдальні.",
      reset: "Скинути алергени",
    },
    mensen: {
      title: "Їдальні",
      none: "Нічого не вибрано = усі їдальні",
      selected: plural({
        one: "Вибрано: {count}",
        few: "Вибрано: {count}",
        many: "Вибрано: {count}",
        other: "Вибрано: {count}",
      }),
      selectAll: "Вибрати всі",
      deselectAll: "Зняти всі",
    },
  },
} satisfies Messages["filter"];
