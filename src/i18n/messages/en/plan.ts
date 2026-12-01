import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "Menu {day}",
  titleToday: "Menu today, {day}",
  heading: "Menu for {day}",
  daySelector: {
    label: "Choose a day",
    today: "Today",
    more: "More",
    calendar: "choose another day in the calendar",
    calendarSelected: "Calendar, selected: {day}",
  },
  mensaNav: "Jump to canteen",
  favorite: "Favourite",
  mealCount: plural({ one: "{count} dish", other: "{count} dishes" }),
  moreMeals: "More dishes",
  moreMealsHint: "Buffet & small portions",
  cardRating: plural({
    one: "{rating} out of 5 stars ({count} rating)",
    other: "{rating} out of 5 stars ({count} ratings)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} dish hidden",
      other: "{count} dishes hidden",
    }),
    shown: plural({
      one: "Showing {count} hidden dish",
      other: "Showing {count} hidden dishes",
    }),
    show: "Show",
    hideAgain: "Hide again",
  },
  noMeals: {
    dayTitle: "The kitchen's closed",
    // {day} is capitalised ("Today", "Wednesday, 07/10/26"), hence sentence start
    dayText: "{day}: no dishes on the menu. Why not check another day?",
    dayTextUnknown:
      "There are no dishes for this day. Why not check another day?",
    filterTitle: "Nothing found",
    filterText: "No dishes match your filters. Try a different selection!",
    resetFilter: "Reset filters",
  },
} satisfies Messages["plan"];
