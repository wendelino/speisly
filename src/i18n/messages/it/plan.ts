import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "Menù {day}",
  titleToday: "Menù di oggi, {day}",
  heading: "Menù di {day}",
  daySelector: {
    label: "Scegli il giorno",
    today: "Oggi",
    more: "Altro",
    calendar: "scegli un altro giorno nel calendario",
    calendarSelected: "Calendario, selezionato: {day}",
  },
  mensaNav: "Vai alla mensa",
  favorite: "Preferito",
  mealCount: plural({ one: "{count} piatto", other: "{count} piatti" }),
  moreMeals: "Altri piatti",
  moreMealsHint: "Buffet e porzioni piccole",
  cardRating: plural({
    one: "{rating} su 5 stelle ({count} valutazione)",
    other: "{rating} su 5 stelle ({count} valutazioni)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} piatto nascosto",
      other: "{count} piatti nascosti",
    }),
    shown: plural({
      one: "Viene mostrato {count} piatto nascosto",
      other: "Vengono mostrati {count} piatti nascosti",
    }),
    show: "Mostra",
    hideAgain: "Nascondi di nuovo",
  },
  noMeals: {
    dayTitle: "Fornelli spenti",
    dayText:
      "Per {day} non ci sono piatti. Passa a dare un’occhiata un altro giorno.",
    dayTextUnknown:
      "Per questo giorno non ci sono piatti. Passa a dare un’occhiata un altro giorno.",
    filterTitle: "Nessun risultato",
    filterText:
      "Nessun piatto corrisponde ai tuoi filtri. Prova con un’altra selezione!",
    resetFilter: "Reimposta filtri",
  },
} satisfies Messages["plan"];
