import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "قوائم الطعام الحالية للمطاعم الجامعية في Martin-Luther-Universität Halle-Wittenberg",
    keywords: "قائمة الطعام,المطعم الجامعي,Mensa,MLU,Halle,هاله,طعام,Speisly",
    logoAlt: "شعار Speisly",
    manifestDescription:
      "Speisly - قائمة طعام المطعم الجامعي في Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – إلى الصفحة الرئيسية",
    nav: "صفحات أخرى",
    feedback: "ملاحظات",
    myData: "بياناتي",
    skipToContent: "الانتقال إلى المحتوى",
    skipToPlan: "الانتقال إلى قائمة الطعام",
  },
  language: {
    label: "اللغة",
    choose: "اختيار اللغة",
    suggestion: "Speisly متوفر أيضًا باللغة العربية.",
    switch: "التبديل",
    dismiss: "إغلاق",
  },
  footer: {
    nav: "تذييل الصفحة",
    plan: "قائمة الطعام",
    contact: "التواصل",
    feedback: "ملاحظات",
    privacy: "الخصوصية",
    imprint: "بيانات الناشر",
    tagline:
      "قوائم طعام المطاعم الجامعية في هاله – سريعة وواضحة ومع تقييماتكم.",
    missingTitle: "هل ينقص شيء؟",
    missingText:
      "ما زال Speisly قيد التطوير ويتحسّن باستمرار. يسعدنا تلقّي كل فكرة!",
    giveFeedback: "إرسال ملاحظة",
    disclaimer:
      "جميع المعلومات دون ضمان، لا سيما ما يتعلق بالأطباق والأسعار والمكونات ومسبّبات الحساسية. مصدر البيانات هو Studentenwerk Halle، والمعتمد هو الإعلانات المعلّقة في المطعم الجامعي.",
    madeWithBefore: "صُنع بكل",
    love: "حب",
    madeWithAfter: "لطلاب هاله",
  },
  back: "رجوع",
  notFound: {
    title: "الصفحة غير موجودة",
    heading: "الطبق فارغ هنا",
    description:
      "هذه الصفحة غير موجودة (أو لم تعد موجودة). ربما يكون طبقك المطلوب في قائمة الطعام؟",
    toPlan: "إلى قائمة الطعام",
  },
} satisfies Messages["common"];
