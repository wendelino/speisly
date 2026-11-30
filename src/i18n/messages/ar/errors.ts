import type { Messages } from "@/i18n/types";

export default {
  generic: "حدث خطأ ما. يُرجى المحاولة مرة أخرى.",
  failed: "لم تنجح العملية",
  failedLater: "لم تنجح العملية. يُرجى المحاولة لاحقًا.",
  rateLimit: "كان ذلك سريعًا بعض الشيء. يُرجى المحاولة بعد بضع دقائق.",
  rating: {
    noConsent: "التقييم ممكن فقط بعد الموافقة على ملفات تعريف الارتباط",
    saveFailed: "خطأ في حفظ التقييم",
    deleteFailed: "خطأ في حذف التقييم",
    notFound: "لم يتم العثور على تقييم",
    created: "تم إنشاء التقييم",
    updated: "تم تحديث التقييم",
    deleted: "تم حذف التقييم",
  },
  comment: {
    likeNoConsent: "الإعجاب ممكن فقط بعد الموافقة على ملفات تعريف الارتباط",
    likeOwn: "لا يمكن الإعجاب بتعليقك الخاص",
    notFound: "لم يتم العثور على التعليق",
  },
} satisfies Messages["errors"];
