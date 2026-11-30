import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtres",
    removeMensen: "Retirer le filtre des cantines",
    removeExcluded: "Retirer le filtre des ingrédients",
    removeDiet: "Retirer le filtre « {diet} »",
    onlyDiet: "{diet} uniquement",
    mensaChip: plural({ one: "{count} cantine", other: "{count} cantines" }),
    excludedChip: plural({
      one: "{count} ingrédient exclu",
      other: "{count} ingrédients exclus",
    }),
  },
  dialog: {
    title: "Filtres",
    description:
      "Choisis ton régime, le tri, les ingrédients à exclure et tes cantines préférées.",
    diet: "Régime",
    dietAll: "Tout",
    sort: "Tri",
    sorts: {
      default: "Par défaut",
      priceAsc: "Moins chers d’abord",
      priceDesc: "Plus chers d’abord",
      rating: "Mieux notés",
    },
    excluded: {
      title: "Exclure des ingrédients",
      none: "Allergènes, porc, alcool…",
      without: "Sans {list}",
      separator: ", ",
      description:
        "Les plats contenant l’un des ingrédients choisis disparaissent du menu.",
      allergens: "Allergènes",
      more: "Autres ingrédients",
      disclaimer:
        "Basé sur l’étiquetage du Studentenwerk, sans garantie : le filtre n’est ni une assurance ni un label halal ou casher. En cas de doute, demande à la cantine.",
      reset: "Réinitialiser",
      done: "Terminé",
    },
    mensen: {
      title: "Cantines",
      none: "Aucune sélection = toutes les cantines",
      selected: plural({
        one: "{count} sélectionnée",
        other: "{count} sélectionnées",
      }),
      selectAll: "Tout sélectionner",
      deselectAll: "Tout désélectionner",
    },
  },
} satisfies Messages["filter"];
