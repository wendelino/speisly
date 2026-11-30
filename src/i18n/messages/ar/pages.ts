import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "المفضّلة",
    description: "أطباقك المفضّلة ومتى تُقدَّم مجددًا.",
    heading: "أطباقك المفضّلة",
    intro:
      "يمكن حفظ الأطباق من صفحتها عبر رمز القلب. وهنا يظهر متى تُقدَّم مجددًا.",
    pushTitle: "الإشعارات",
    pushText:
      "نُعلمك مساء اليوم السابق عندما يكون أحد أطباقك المفضّلة في القائمة.",
    loading: "جارٍ تحميل المفضّلة…",
    remove: "إزالة من المفضّلة",
    script: {
      empty: "لا توجد مفضّلات بعد. يمكن الضغط على «حفظ» في صفحة أي طبق.",
      loadFailed: "تعذّر تحميل المفضّلة. هل الاتصال بالإنترنت متاح؟",
      next: "{day} · {mensen}",
      notPlanned: "غير مُدرج حاليًا",
      notPlannedLast: "غير مُدرج حاليًا · آخر مرة {day}",
      enable: "تفعيل",
      disable: "إيقاف",
      pushUnsupported:
        "هذا المتصفح لا يدعم الإشعارات. على iPhone يعمل ذلك بعد إضافة Speisly إلى الشاشة الرئيسية.",
      pushBlocked:
        "الإشعارات محظورة في المتصفح. يمكن السماح بها من إعدادات الموقع.",
      pushActive:
        "مفعّل: تصل رسالة مساء اليوم السابق عندما يكون أحد أطباقك المفضّلة في القائمة.",
    },
  },
  myData: {
    title: "بياناتي",
    description:
      "تقييماتك وتعليقاتك وإعجاباتك ومفضّلاتك في Speisly – للعرض أو التصدير أو الحذف.",
    heading: "بياناتي",
    intro:
      "كل ما حفظه Speisly لهذا المتصفح. لا توجد حسابات: نتعرّف عليك فقط عبر ملف تعريف ارتباط.",
    favoritesTitle: "المفضّلة والإشعارات",
    favoritesHint: "أطباقك المحفوظة",
    priceTitle: "أسعاري",
    priceText:
      "ما الأسعار التي تدفعها؟ ستعرضها قائمة الطعام والترتيب. تُحفَظ في هذا المتصفح فقط.",
    ratings: "التقييمات",
    loading: "جارٍ تحميل بياناتك…",
    likes: "الإعجابات",
    exportTitle: "تصدير البيانات",
    exportText: "تنزيل كل ما يظهر أعلاه كملف JSON، بما في ذلك مفضّلاتك.",
    exportButton: "تنزيل كملف JSON",
    deleteTitle: "حذف جميع بياناتي",
    deleteText:
      "يحذف تقييماتك وتعليقاتك وإعجاباتك ومفضّلاتك والإشعارات على هذا الجهاز. لا يمكن التراجع عن ذلك.",
    deleteAll: "حذف الكل",
    deleteConfirm: "نعم، حذف نهائي",
    cancel: "إلغاء",
    browserNote:
      "بياناتك مرتبطة بهذا المتصفح. في متصفح آخر أو في نافذة خاصة أو بعد حذف ملفات تعريف الارتباط تكون البداية من دونها.",
    edit: "تعديل",
    remove: "حذف",
    script: {
      status: {
        pending: "قيد المراجعة",
        approved: "منشور",
        rejected: "غير منشور",
      },
      statusLikes: plural({
        zero: "{status} · لا إعجابات",
        one: "{status} · إعجاب واحد",
        two: "{status} · إعجابان",
        few: "{status} · {count} إعجابات",
        many: "{status} · {count} إعجابًا",
        other: "{status} · {count} إعجاب",
      }),
      noFavorites: "لا توجد أطباق محفوظة بعد",
      favoritesCount: plural({
        zero: "لا أطباق محفوظة",
        one: "طبق واحد محفوظ",
        two: "طبقان محفوظان",
        few: "{count} أطباق محفوظة",
        many: "{count} طبقًا محفوظًا",
        other: "{count} طبق محفوظ",
      }),
      editLabel: "{meal}: تعديل التقييم",
      removeLabel: "{meal}: حذف التقييم",
      confirmRemove: "حذف فعلًا؟",
      retry: "خطأ – إعادة المحاولة؟",
      noRatings: "لا توجد تقييمات منك بعد.",
      loadFailed: "تعذّر تحميل بياناتك. هل الاتصال بالإنترنت متاح؟",
      since: "محفوظة منذ {date}.",
      deleted: "تم حذف كل شيء.",
      exportNote: "البيانات التي حفظها Speisly للمعرّف المستعار لهذا المتصفح.",
    },
  },
  contact: {
    title: "التواصل",
    description: "أسئلة أو أفكار أو خطأ ما؟ يسعدنا تلقّي رسالتك.",
    heading: "يسعدنا سماعك",
    intro: "أسئلة أو أفكار أو خطأ ما؟ سنرد عليك في أسرع وقت ممكن.",
  },
  feedback: {
    title: "ملاحظات",
    description:
      "ما الذي يعجبك في Speisly وما الذي يمكننا تحسينه؟ يسعدنا معرفة رأيك.",
    heading: "ما رأيك في Speisly؟",
    intro:
      "يسعدنا معرفة ما يعجبك وما يمكننا تحسينه. لا حاجة إلى اسم أو بريد إلكتروني.",
  },
  form: {
    email: "بريدك الإلكتروني",
    emailPlaceholder: "name@example.com",
    contactMessage: "رسالتك",
    feedbackMessage: "ما رأيك؟",
    contactPlaceholder: "كل ما يدور في ذهنك مرحَّب به هنا. يسعدنا الاستماع!",
    feedbackPlaceholder: "أوقات التحميل رائعة! لكن ...",
    consent: "قرأتُ {link} وأوافق على معالجة بياناتي.",
    privacyLink: "سياسة الخصوصية",
    submitContact: "إرسال",
    submitFeedback: "إرسال الملاحظات",
    sending: "جارٍ الإرسال...",
    successContact: "شكرًا! استلمنا رسالتك وسنرد قريبًا.",
    successFeedback: "شكرًا على ملاحظاتك!",
    script: {
      emailMissing: "البريد الإلكتروني مفقود.",
      emailInvalid: "لا يبدو هذا عنوان بريد إلكتروني صالحًا.",
      messageTooShort: "يُرجى كتابة ما لا يقل عن {min} من الأحرف.",
      consentMissing: "يُرجى الموافقة على سياسة الخصوصية.",
    },
  },
  offline: {
    title: "غير متصل",
    heading: "لا يوجد اتصال حاليًا",
    description: "لم تُحفظ هذه الصفحة بعد. سنتابع فور عودة الاتصال.",
    toPlan: "إلى قائمة الطعام",
    available: "متاح دون اتصال:",
    banner: "غير متصل – يُعرض آخر محتوى تم تحميله",
    script: {
      home: "الصفحة الرئيسية (آخر تحميل)",
    },
  },
} satisfies Messages["pages"];
