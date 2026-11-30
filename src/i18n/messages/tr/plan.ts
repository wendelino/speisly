import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "{day} menüsü",
  heading: "{day} için menü",
  daySelector: {
    label: "Gün seç",
    today: "Bugün",
    todayLabel: "Bugün, {day}",
    more: "Daha fazla",
    calendar: "Takvimden başka bir gün seç",
    calendarSelected: "Takvim, seçili: {day}",
  },
  mensaNav: "Yemekhaneye git",
  mealCount: plural({ one: "{count} yemek", other: "{count} yemek" }),
  moreMeals: "Diğer yemekler",
  moreMealsHint: "Büfe ve küçük porsiyonlar",
  cardRating: plural({
    one: "5 üzerinden {rating} yıldız ({count} değerlendirme)",
    other: "5 üzerinden {rating} yıldız ({count} değerlendirme)",
  }),
  hiddenNote: {
    hidden: plural({
      one: "{count} yemek gizlendi",
      other: "{count} yemek gizlendi",
    }),
    shown: plural({
      one: "{count} gizli yemek gösteriliyor",
      other: "{count} gizli yemek gösteriliyor",
    }),
    show: "Göster",
    hideAgain: "Tekrar gizle",
  },
  noMeals: {
    dayTitle: "Mutfak kapalı",
    dayText: "{day} için yemek yok. Başka bir güne göz at.",
    dayTextUnknown: "Bu gün için yemek yok. Başka bir güne göz at.",
    filterTitle: "Hiçbir şey bulunamadı",
    filterText: "Filtrelerine uyan yemek yok. Başka bir seçim dene!",
    resetFilter: "Filtreleri sıfırla",
  },
} satisfies Messages["plan"];
