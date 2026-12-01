import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "Меню: {day}",
  titleToday: "Меню на сьогодні, {day}",
  heading: "Меню: {day}",
  daySelector: {
    label: "Вибрати день",
    today: "Сьогодні",
    more: "Ще",
    calendar: "вибрати інший день у календарі",
    calendarSelected: "Календар, вибрано: {day}",
  },
  mensaNav: "Перейти до їдальні",
  favorite: "Улюблене",
  mealCount: plural({
    one: "{count} страва",
    few: "{count} страви",
    many: "{count} страв",
    other: "{count} страви",
  }),
  moreMeals: "Інші страви",
  moreMealsHint: "Буфет і малі порції",
  cardRating: plural({
    one: "{rating} з 5 зірок ({count} оцінка)",
    few: "{rating} з 5 зірок ({count} оцінки)",
    many: "{rating} з 5 зірок ({count} оцінок)",
    other: "{rating} з 5 зірок ({count} оцінки)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} страву приховано",
      few: "{count} страви приховано",
      many: "{count} страв приховано",
      other: "{count} страви приховано",
    }),
    shown: plural({
      one: "Показано {count} приховану страву",
      few: "Показано {count} приховані страви",
      many: "Показано {count} прихованих страв",
      other: "Показано {count} прихованої страви",
    }),
    show: "Показати",
    hideAgain: "Знову приховати",
  },
  noMeals: {
    dayTitle: "Кухня відпочиває",
    dayText: "{day}: страв немає. Зазирни в інший день.",
    dayTextUnknown: "Цього дня страв немає. Зазирни в інший день.",
    filterTitle: "Нічого не знайдено",
    filterText:
      "Жодна страва не відповідає твоїм фільтрам. Спробуй інший вибір!",
    resetFilter: "Скинути фільтри",
  },
} satisfies Messages["plan"];
