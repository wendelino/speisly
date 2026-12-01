import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "Menú del {day}",
  titleToday: "Menú de hoy, {day}",
  heading: "Menú del {day}",
  daySelector: {
    label: "Elegir día",
    today: "Hoy",
    more: "Más",
    calendar: "elegir otro día en el calendario",
    calendarSelected: "Calendario, seleccionado: {day}",
  },
  mensaNav: "Ir al comedor",
  favorite: "Favorito",
  mealCount: plural({ one: "{count} plato", other: "{count} platos" }),
  moreMeals: "Más platos",
  moreMealsHint: "Bufé y raciones pequeñas",
  cardRating: plural({
    one: "{rating} de 5 estrellas ({count} valoración)",
    other: "{rating} de 5 estrellas ({count} valoraciones)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} plato oculto",
      other: "{count} platos ocultos",
    }),
    shown: plural({
      one: "Se muestra {count} plato oculto",
      other: "Se muestran {count} platos ocultos",
    }),
    show: "Mostrar",
    hideAgain: "Volver a ocultar",
  },
  noMeals: {
    dayTitle: "La cocina descansa",
    dayText: "{day}: no hay platos. Pásate otro día.",
    dayTextUnknown: "Este día no hay platos. Pásate otro día.",
    filterTitle: "No hay resultados",
    filterText:
      "Ningún plato coincide con tus filtros. ¡Prueba con otra selección!",
    resetFilter: "Restablecer filtros",
  },
} satisfies Messages["plan"];
