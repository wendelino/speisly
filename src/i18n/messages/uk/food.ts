import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Веганське",
    veggie: "Вегетаріанське",
    meat: "М’ясо",
    fish: "Риба",
    notVeggie: "Тваринний сичуг",
  },
  allergens: {
    A: { label: "Глютен", hint: "Пшениця, жито, ячмінь, овес, спельта" },
    B: { label: "Ракоподібні", hint: "" },
    C: { label: "Яйця", hint: "" },
    D: { label: "Арахіс", hint: "" },
    E: { label: "Соя", hint: "" },
    F: { label: "Молоко", hint: "включно з лактозою" },
    G: { label: "Горіхи", hint: "Мигдаль, волоські горіхи, кеш’ю, …" },
    H: { label: "Селера", hint: "" },
    I: { label: "Гірчиця", hint: "" },
    J: { label: "Кунжут", hint: "" },
    K: { label: "Сульфіти", hint: "" },
    L: { label: "Люпин", hint: "" },
    M: { label: "Молюски", hint: "" },
    N: { label: "Риба", hint: "" },
  },
  exclusions: {
    "45": { label: "Свинина", hint: "" },
    "46": { label: "Яловичина", hint: "" },
    "12": { label: "Алкоголь", hint: "" },
    "65": { label: "Желатин", hint: "зазвичай зі свинини" },
  },
} satisfies Messages["food"];
