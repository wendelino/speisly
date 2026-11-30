import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Фільтр",
    removeMensen: "Прибрати фільтр їдалень",
    removeExcluded: "Прибрати фільтр інгредієнтів",
    removeDiet: "Прибрати фільтр «{diet}»",
    onlyDiet: "Лише: {diet}",
    mensaChip: plural({
      one: "{count} їдальня",
      few: "{count} їдальні",
      many: "{count} їдалень",
      other: "{count} їдальні",
    }),
    excludedChip: plural({
      one: "Без {count} інгредієнта",
      few: "Без {count} інгредієнтів",
      many: "Без {count} інгредієнтів",
      other: "Без {count} інгредієнта",
    }),
  },
  dialog: {
    title: "Фільтр",
    description:
      "Обери харчування, сортування, інгредієнти для виключення й улюблені їдальні.",
    diet: "Харчування",
    dietAll: "Усе",
    sort: "Сортування",
    sorts: {
      default: "Стандартно",
      priceAsc: "Спершу дешевші",
      priceDesc: "Спершу дорожчі",
      rating: "Найкраща оцінка",
    },
    excluded: {
      title: "Виключити інгредієнти",
      none: "Алергени, свинина, алкоголь…",
      without: "Без: {list}",
      separator: ", ",
      description:
        "Страви з будь-яким із вибраних інгредієнтів зникають із меню.",
      allergens: "Алергени",
      more: "Інші інгредієнти",
      disclaimer:
        "Дані взято з маркування Studentenwerk Halle, без гарантії: фільтр нічого не гарантує і не є сертифікатом халяль чи кошер. Якщо сумніваєшся, перепитай у їдальні.",
      reset: "Скинути",
      done: "Готово",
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
