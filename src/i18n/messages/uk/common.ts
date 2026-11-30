import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Актуальне меню їдалень Martin-Luther-Universität Halle-Wittenberg",
    keywords: "меню,їдальня,їдальні,Mensa,MLU,Галле,Halle,їжа,Speisly",
    logoAlt: "Логотип Speisly",
    manifestDescription:
      "Speisly – меню їдалень Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – на головну",
    nav: "Інші сторінки",
    feedback: "Відгук",
    myData: "Мої дані",
  },
  language: {
    label: "Мова",
    choose: "Вибрати мову",
    suggestion: "Speisly також доступний українською.",
    switch: "Перейти",
    dismiss: "Закрити",
    legalOnlyEnglish: "Цей текст доступний лише німецькою та англійською.",
  },
  footer: {
    nav: "Нижній колонтитул",
    plan: "Меню",
    contact: "Контакти",
    feedback: "Відгук",
    privacy: "Захист даних",
    imprint: "Вихідні дані",
    tagline: "Меню їдалень у Галле – швидко, наочно і з вашими оцінками.",
    missingTitle: "Чогось бракує?",
    missingText:
      "Speisly ще в розробці й постійно стає кращим. Будемо раді кожній ідеї!",
    giveFeedback: "Залишити відгук",
    disclaimer:
      "Усі дані без гарантії, особливо щодо страв, цін, складу та алергенів. Дані надає Studentenwerk Halle; чинною є інформація на стендах у їдальні.",
    madeWithBefore: "З",
    love: "любов’ю",
    madeWithAfter: "для студентів у Галле",
  },
  back: "Назад",
  notFound: {
    title: "Сторінку не знайдено",
    heading: "Тут тарілка порожня",
    description:
      "Такої сторінки, на жаль, немає (вже). Може, твоя страва знайдеться в меню?",
    toPlan: "До меню",
  },
} satisfies Messages["common"];
