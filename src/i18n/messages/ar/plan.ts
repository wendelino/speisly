import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "قائمة الطعام {day}",
  titleToday: "قائمة الطعام اليوم، {day}",
  heading: "قائمة الطعام ليوم {day}",
  daySelector: {
    label: "اختيار اليوم",
    today: "اليوم",
    more: "المزيد",
    calendar: "اختيار يوم آخر من التقويم",
    calendarSelected: "التقويم، المحدد: {day}",
  },
  mensaNav: "الانتقال إلى المطعم",
  favorite: "مفضّل",
  mealCount: plural({
    zero: "لا أطباق",
    one: "طبق واحد",
    two: "طبقان",
    few: "{count} أطباق",
    many: "{count} طبقًا",
    other: "{count} طبق",
  }),
  moreMeals: "أطباق أخرى",
  moreMealsHint: "بوفيه وحصص صغيرة",
  cardRating: plural({
    zero: "{rating} من 5 نجوم (لا تقييمات)",
    one: "{rating} من 5 نجوم (تقييم واحد)",
    two: "{rating} من 5 نجوم (تقييمان)",
    few: "{rating} من 5 نجوم ({count} تقييمات)",
    many: "{rating} من 5 نجوم ({count} تقييمًا)",
    other: "{rating} من 5 نجوم ({count} تقييم)",
  }),
  hiddenNote: {
    hidden: plural({
      zero: "لم يُخفَ أي طبق",
      one: "تم إخفاء طبق واحد",
      two: "تم إخفاء طبقين",
      few: "تم إخفاء {count} أطباق",
      many: "تم إخفاء {count} طبقًا",
      other: "تم إخفاء {count} طبق",
    }),
    shown: plural({
      zero: "لا تُعرض أطباق مخفية",
      one: "يُعرض طبق مخفي واحد",
      two: "يُعرض طبقان مخفيان",
      few: "تُعرض {count} أطباق مخفية",
      many: "يُعرض {count} طبقًا مخفيًا",
      other: "يُعرض {count} طبق مخفي",
    }),
    show: "عرض",
    hideAgain: "إخفاء مجددًا",
  },
  noMeals: {
    dayTitle: "المطبخ مغلق",
    dayText: "لا توجد أطباق {day}. ربما في يوم آخر؟",
    dayTextUnknown: "لا توجد أطباق في هذا اليوم. ربما في يوم آخر؟",
    filterTitle: "لم يُعثر على شيء",
    filterText: "لا توجد أطباق تطابق الفلاتر المختارة. ربما مع اختيار آخر؟",
    resetFilter: "إعادة ضبط الفلاتر",
  },
} satisfies Messages["plan"];
