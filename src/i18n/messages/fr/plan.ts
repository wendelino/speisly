import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "Menu du {day}",
  titleToday: "Menu du jour, {day}",
  heading: "Menu du {day}",
  daySelector: {
    label: "Choisir un jour",
    today: "Aujourd’hui",
    more: "Plus",
    calendar: "choisir un autre jour dans le calendrier",
    calendarSelected: "Calendrier, sélectionné : {day}",
  },
  mensaNav: "Aller à la cantine",
  favorite: "Favori",
  mealCount: plural({ one: "{count} plat", other: "{count} plats" }),
  moreMeals: "Autres plats",
  moreMealsHint: "Buffet et petites portions",
  cardRating: plural({
    one: "{rating} sur 5 étoiles ({count} avis)",
    other: "{rating} sur 5 étoiles ({count} avis)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} plat masqué",
      other: "{count} plats masqués",
    }),
    shown: plural({
      one: "{count} plat masqué est affiché",
      other: "{count} plats masqués sont affichés",
    }),
    show: "Afficher",
    hideAgain: "Masquer à nouveau",
  },
  noMeals: {
    dayTitle: "Les fourneaux sont éteints",
    dayText: "{day} : aucun plat au menu. Repasse un autre jour !",
    dayTextUnknown: "Aucun plat au menu ce jour-là. Repasse un autre jour !",
    filterTitle: "Rien trouvé",
    filterText:
      "Aucun plat ne correspond à tes filtres. Essaie une autre sélection !",
    resetFilter: "Réinitialiser les filtres",
  },
} satisfies Messages["plan"];
