import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "تصفية",
    removeMensen: "إزالة فلتر المطاعم",
    removeExcluded: "إزالة فلتر المكوّنات",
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
    excludedChip: plural({
      zero: "بدون مكوّنات",
      one: "بدون مكوّن واحد",
      two: "بدون مكوّنَين",
      few: "بدون {count} مكوّنات",
      many: "بدون {count} مكوّنًا",
      other: "بدون {count} مكوّن",
    }),
  },
  dialog: {
    title: "تصفية",
    description:
      "اختيار النظام الغذائي والترتيب والمكوّنات المستبعدة والمطاعم المفضّلة.",
    diet: "النظام الغذائي",
    dietAll: "الكل",
    sort: "الترتيب",
    sorts: {
      default: "افتراضي",
      priceAsc: "الأرخص أولًا",
      priceDesc: "الأغلى أولًا",
      rating: "الأعلى تقييمًا",
    },
    excluded: {
      title: "استبعاد مكوّنات",
      none: "مسبّبات الحساسية، لحم الخنزير، الكحول…",
      without: "بدون {list}",
      separator: "، ",
      description:
        "الأطباق التي تحتوي على أحد المكوّنات المختارة تختفي من قائمة الطعام.",
      allergens: "مسبّبات الحساسية",
      more: "مكوّنات أخرى",
      disclaimer:
        "يعتمد ذلك على تصنيف Studentenwerk دون ضمان: الفلتر ليس ضمانًا ولا شهادة حلال أو كوشر. عند الشك يُرجى السؤال في المطعم الجامعي.",
      reset: "إعادة ضبط",
      done: "تم",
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
