import type { Messages } from "@/i18n/types";

export default {
  generic: "Bir şeyler ters gitti. Lütfen tekrar dene.",
  failed: "İşlem başarısız oldu",
  failedLater: "İşlem başarısız oldu. Lütfen daha sonra tekrar dene.",
  rateLimit: "Biraz hızlı oldu. Lütfen birkaç dakika sonra tekrar dene.",
  rating: {
    noConsent: "Değerlendirme yalnızca çerez onayıyla mümkün",
    saveFailed: "Değerlendirme kaydedilemedi",
    deleteFailed: "Değerlendirme silinemedi",
    notFound: "Değerlendirme bulunamadı",
    created: "Değerlendirme oluşturuldu",
    updated: "Değerlendirme güncellendi",
    deleted: "Değerlendirme silindi",
  },
  comment: {
    likeNoConsent: "Beğenmek yalnızca çerez onayıyla mümkün",
    likeOwn: "Kendi yorumunu beğenemezsin",
    notFound: "Yorum bulunamadı",
  },
} satisfies Messages["errors"];
