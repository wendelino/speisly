import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtres",
    removeMensen: "Retirer le filtre des cantines",
    removeAllergens: "Retirer le filtre des allergènes",
    removeDiet: "Retirer le filtre « {diet} »",
    onlyDiet: "{diet} uniquement",
    mensaChip: plural({ one: "{count} cantine", other: "{count} cantines" }),
    allergenChip: plural({
      one: "{count} allergène exclu",
      other: "{count} allergènes exclus",
    }),
  },
  dialog: {
    title: "Filtres",
    description:
      "Choisis ton régime, les allergènes, le tri et tes cantines préférées.",
    diet: "Régime",
    dietAll: "Tout",
    sort: "Tri",
    sorts: {
      default: "Par défaut",
      priceAsc: "Moins chers d’abord",
      priceDesc: "Plus chers d’abord",
      rating: "Mieux notés",
    },
    allergens: {
      title: "Masquer des allergènes",
      none: "Rien de masqué",
      without: "Sans {list}",
      separator: ", ",
      disclaimer:
        "Les plats contenant l’un des allergènes choisis disparaissent du menu. Les informations viennent du Studentenwerk et sont sans garantie : le filtre n’est pas une assurance. En cas de doute, demande à la cantine.",
      reset: "Réinitialiser les allergènes",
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
