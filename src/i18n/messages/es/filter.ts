import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtros",
    removeMensen: "Quitar filtro de comedores",
    removeAllergens: "Quitar filtro de alérgenos",
    removeDiet: "Quitar filtro «{diet}»",
    onlyDiet: "Solo {diet}",
    mensaChip: plural({ one: "{count} comedor", other: "{count} comedores" }),
    allergenChip: plural({
      one: "Sin {count} alérgeno",
      other: "Sin {count} alérgenos",
    }),
  },
  dialog: {
    title: "Filtros",
    description: "Elige alimentación, alérgenos, orden y comedores favoritos.",
    diet: "Alimentación",
    dietAll: "Todo",
    sort: "Orden",
    sorts: {
      default: "Predeterminado",
      priceAsc: "Más baratos primero",
      priceDesc: "Más caros primero",
      rating: "Mejor valorados",
    },
    allergens: {
      title: "Ocultar alérgenos",
      none: "No se oculta nada",
      without: "Sin {list}",
      separator: ", ",
      disclaimer:
        "Los platos que contienen alguno de los alérgenos elegidos desaparecen del menú. Se basa en la información del Studentenwerk, sin garantía: el filtro no es ninguna garantía. Si tienes dudas, pregunta en el comedor.",
      reset: "Restablecer alérgenos",
    },
    mensen: {
      title: "Comedores",
      none: "Sin selección = todos los comedores",
      selected: plural({
        one: "{count} seleccionado",
        other: "{count} seleccionados",
      }),
      selectAll: "Seleccionar todos",
      deselectAll: "Quitar todos",
    },
  },
} satisfies Messages["filter"];
