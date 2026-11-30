import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtros",
    removeMensen: "Quitar filtro de comedores",
    removeExcluded: "Quitar filtro de ingredientes",
    removeDiet: "Quitar filtro «{diet}»",
    onlyDiet: "Solo {diet}",
    mensaChip: plural({ one: "{count} comedor", other: "{count} comedores" }),
    excludedChip: plural({
      one: "Sin {count} ingrediente",
      other: "Sin {count} ingredientes",
    }),
  },
  dialog: {
    title: "Filtros",
    description:
      "Elige alimentación, orden, ingredientes a excluir y comedores favoritos.",
    diet: "Alimentación",
    dietAll: "Todo",
    sort: "Orden",
    sorts: {
      default: "Predeterminado",
      priceAsc: "Más baratos primero",
      priceDesc: "Más caros primero",
      rating: "Mejor valorados",
    },
    excluded: {
      title: "Excluir ingredientes",
      none: "Alérgenos, cerdo, alcohol…",
      without: "Sin {list}",
      separator: ", ",
      description:
        "Los platos con alguno de los ingredientes elegidos desaparecen del menú.",
      allergens: "Alérgenos",
      more: "Otros ingredientes",
      disclaimer:
        "Se basa en el etiquetado del Studentenwerk, sin garantía: el filtro no es ninguna garantía ni un sello halal o kosher. Si tienes dudas, pregunta en el comedor.",
      reset: "Restablecer",
      done: "Listo",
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
