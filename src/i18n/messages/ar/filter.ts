import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "تصفية",
    removeMensen: "إزالة فلتر المطاعم",
    removeAllergens: "إزالة فلتر مسبّبات الحساسية",
    removeDiet: "إزالة فلتر «{diet}»",
    onlyDiet: "{diet} فقط",
    mensaChip: plural({
      zero: "لا مطاعم",
      one: "مطعم واحد",
      two: "مطعمان",
      few: "{count} مطاعم",
      many: "{count} مطعمًا",
      other: "{count} مطعم",
    }),
    allergenChip: plural({
      zero: "بدون مسبّبات حساسية",
      one: "بدون مسبّب حساسية واحد",
      two: "بدون مسبّبَي حساسية",
      few: "بدون {count} مسبّبات حساسية",
      many: "بدون {count} مسبّبًا للحساسية",
      other: "بدون {count} مسبّب حساسية",
    }),
  },
  dialog: {
    title: "تصفية",
    description:
      "اختيار النظام الغذائي ومسبّبات الحساسية والترتيب والمطاعم المفضّلة.",
    diet: "النظام الغذائي",
    dietAll: "الكل",
    sort: "الترتيب",
    sorts: {
      default: "افتراضي",
      priceAsc: "الأرخص أولًا",
      priceDesc: "الأغلى أولًا",
      rating: "الأعلى تقييمًا",
    },
    allergens: {
      title: "إخفاء مسبّبات الحساسية",
      none: "لا شيء مخفي",
      without: "بدون {list}",
      separator: "، ",
      disclaimer:
        "الأطباق التي تحتوي على أحد مسبّبات الحساسية المختارة تختفي من قائمة الطعام. يعتمد ذلك على بيانات Studentenwerk دون ضمان: الفلتر ليس ضمانًا. عند الشك يُرجى السؤال في المطعم الجامعي.",
      reset: "إعادة ضبط مسبّبات الحساسية",
    },
    mensen: {
      title: "المطاعم الجامعية",
      none: "بدون اختيار = كل المطاعم",
      selected: plural({
        zero: "لم يُختر شيء",
        one: "تم اختيار واحد",
        two: "تم اختيار اثنين",
        few: "تم اختيار {count}",
        many: "تم اختيار {count}",
        other: "تم اختيار {count}",
      }),
      selectAll: "اختيار الكل",
      deselectAll: "إلغاء اختيار الكل",
    },
  },
} satisfies Messages["filter"];
