import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "نباتي صرف",
    veggie: "نباتي",
    meat: "لحوم",
    fish: "سمك",
    notVeggie: "منفحة حيوانية",
  },
  allergens: {
    A: {
      label: "الغلوتين",
      hint: "القمح، الجاودار، الشعير، الشوفان، قمح الإسبلت",
    },
    B: { label: "القشريات", hint: "" },
    C: { label: "البيض", hint: "" },
    D: { label: "الفول السوداني", hint: "" },
    E: { label: "الصويا", hint: "" },
    F: { label: "الحليب", hint: "بما في ذلك اللاكتوز" },
    G: { label: "المكسرات", hint: "اللوز، الجوز، الكاجو، …" },
    H: { label: "الكرفس", hint: "" },
    I: { label: "الخردل", hint: "" },
    J: { label: "السمسم", hint: "" },
    K: { label: "الكبريتيت", hint: "" },
    L: { label: "الترمس", hint: "" },
    M: { label: "الرخويات", hint: "" },
    N: { label: "السمك", hint: "" },
  },
  exclusions: {
    "45": { label: "لحم الخنزير", hint: "" },
    "46": { label: "لحم البقر", hint: "" },
    "12": { label: "الكحول", hint: "" },
    "65": { label: "الجيلاتين", hint: "غالبًا من الخنزير" },
  },
} satisfies Messages["food"];
