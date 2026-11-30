import type { Messages } from "@/i18n/types";

export default {
  generic: "Щось пішло не так. Спробуй ще раз.",
  failed: "Не вдалося",
  failedLater: "Не вдалося. Спробуй пізніше.",
  rateLimit: "Трохи зашвидко. Спробуй ще раз за кілька хвилин.",
  rating: {
    noConsent: "Оцінювати можна лише за згоди на cookie",
    saveFailed: "Не вдалося зберегти оцінку",
    deleteFailed: "Не вдалося видалити оцінку",
    notFound: "Оцінку не знайдено",
    created: "Оцінку додано",
    updated: "Оцінку оновлено",
    deleted: "Оцінку видалено",
  },
  comment: {
    likeNoConsent: "Вподобати можна лише за згоди на cookie",
    likeOwn: "Свій коментар вподобати не можна",
    notFound: "Коментар не знайдено",
  },
} satisfies Messages["errors"];
