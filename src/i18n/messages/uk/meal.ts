import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices: "Ціни: студенти {student}, співробітники {staff}, гості {guest}.",
    rating: plural({
      one: "Оцінка: {avg} з 5 зірок ({count} оцінка).",
      few: "Оцінка: {avg} з 5 зірок ({count} оцінки).",
      many: "Оцінка: {avg} з 5 зірок ({count} оцінок).",
      other: "Оцінка: {avg} з 5 зірок ({count} оцінки).",
    }),
  },
  extras: "До страви",
  original: "Оригінал: {name}",
  tabs: {
    label: "Деталі страви",
    ratings: "Оцінки",
    ingredients: "Склад і добавки",
    ingredientsShort: "Склад",
    history: "Історія в меню",
    historyShort: "Історія",
    count: plural({
      one: "{count} запис",
      few: "{count} записи",
      many: "{count} записів",
      other: "{count} запису",
    }),
  },
  prices: {
    student: "Студенти",
    staff: "Співробітники",
    guest: "Гості",
    none: "ціну не вказано",
  },
  ingredients: {
    empty: "Немає даних про склад.",
    disclaimer:
      "Дані без гарантії. Чинною є інформація на стендах у їдальні – якщо маєш алергію чи непереносимість і сумніваєшся, перепитай на місці.",
    moreInfo: "Більше про харчові добавки та алергени",
  },
  history: {
    empty: "Даних про появу в меню ще немає",
    servings: plural({
      one: "раз у меню",
      few: "рази в меню",
      many: "разів у меню",
      other: "разу в меню",
    }),
    mensas: plural({
      one: "їдальня",
      few: "їдальні",
      many: "їдалень",
      other: "їдальні",
    }),
    last: "востаннє",
    firstServed: "Уперше: {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} оцінка · {price}",
      few: "· {count} оцінки · {price}",
      many: "· {count} оцінок · {price}",
      other: "· {count} оцінки · {price}",
    }),
    noRatings: "Ще немає оцінок · {price}",
  },
} satisfies Messages["meal"];
