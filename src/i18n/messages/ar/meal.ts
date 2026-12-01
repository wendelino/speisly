import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices: "الأسعار: للطلاب {student}، للموظفين {staff}، للزوار {guest}.",
    rating: plural({
      zero: "التقييم: {avg} من 5 نجوم (لا تقييمات).",
      one: "التقييم: {avg} من 5 نجوم (تقييم واحد).",
      two: "التقييم: {avg} من 5 نجوم (تقييمان).",
      few: "التقييم: {avg} من 5 نجوم ({count} تقييمات).",
      many: "التقييم: {avg} من 5 نجوم ({count} تقييمًا).",
      other: "التقييم: {avg} من 5 نجوم ({count} تقييم).",
    }),
  },
  extras: "يُقدَّم معه",
  original: "الاسم الأصلي: {name}",
  tabs: {
    label: "تفاصيل الطبق",
    ratings: "التقييمات",
    ingredients: "المكونات",
    ingredientsShort: "المكونات",
    history: "سجل التقديم",
    historyShort: "السجل",
    count: plural({
      zero: "لا عناصر",
      one: "عنصر واحد",
      two: "عنصران",
      few: "{count} عناصر",
      many: "{count} عنصرًا",
      other: "{count} عنصر",
    }),
  },
  prices: {
    student: "الطلاب",
    staff: "الموظفون",
    guest: "الزوار",
    none: "لا يوجد سعر",
  },
  ingredients: {
    empty: "لا توجد معلومات عن المكونات.",
    disclaimer:
      "المعلومات دون ضمان. المعتمد هو الإعلانات المعلّقة في المطعم الجامعي – في حال الحساسية أو عدم التحمّل يُرجى السؤال في المكان عند الشك.",
    moreInfo: "المزيد عن المواد المضافة ومسبّبات الحساسية",
  },
  history: {
    empty: "لا توجد بيانات تقديم بعد",
    servings: plural({
      zero: "مرات",
      one: "مرة",
      two: "مرتان",
      few: "مرات",
      many: "مرةً",
      other: "مرة",
    }),
    mensas: plural({
      zero: "مطاعم",
      one: "مطعم",
      two: "مطعمان",
      few: "مطاعم",
      many: "مطعمًا",
      other: "مطعم",
    }),
    last: "آخر مرة",
    firstServed: "أول مرة في {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      zero: "· لا تقييمات · {price}",
      one: "· تقييم واحد · {price}",
      two: "· تقييمان · {price}",
      few: "· {count} تقييمات · {price}",
      many: "· {count} تقييمًا · {price}",
      other: "· {count} تقييم · {price}",
    }),
    noRatings: "لا توجد تقييمات بعد · {price}",
  },
} satisfies Messages["meal"];
