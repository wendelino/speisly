import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "Хочеш печива?",
    text: "Ми використовуємо cookie, щоб зберігати твої оцінки й робити Speisly зручнішим. Докладніше – у нашій {link}.",
    privacyLink: "політиці конфіденційності",
    reject: "Відхилити",
    accept: "Прийняти",
    saved: "Налаштування cookie збережено",
    updated: "Налаштування cookie оновлено",
  },
  required: {
    title: "Потрібна згода",
    text: "Щоб оцінювати страви, нам потрібна твоя згода на cookie.",
    open: "Відкрити налаштування cookie",
  },
  change: "Змінити налаштування cookie",
} satisfies Messages["consent"];
