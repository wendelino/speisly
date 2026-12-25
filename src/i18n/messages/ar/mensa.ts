import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "مفتوح",
    soon: "يغلق الساعة {time}",
    before: "يفتح الساعة {time}",
    after: "مغلق",
    closed: "مغلق اليوم",
    closedOnDay: "مغلق",
    range: "{from}–{to}",
    until: "حتى {time}",
    moreInfo: "معلومات ومواعيد العمل",
  },
  drawer: {
    description: "العنوان ومواعيد العمل",
    address: "العنوان",
    hours: "مواعيد العمل",
    hotFood: "وجبات ساخنة",
    hotFoodFrom: "من {time}",
    cafebar: "المقهى",
    cafebarLocation: {
      groundFloor: "الطابق الأرضي",
      merseburg: "الطابق الثاني، Hg/A",
    },
    closed: "مغلق",
    today: "اليوم",
    note: "تسري المواعيد خلال الفصل الدراسي. يعلن Studentenwerk عن الإغلاقات، مثلًا في الصيف، بشكل منفصل.",
    website: "صفحة Studentenwerk",
    maps: "عرض في خرائط Google",
  },
} satisfies Messages["mensa"];
