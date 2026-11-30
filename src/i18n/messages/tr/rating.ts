import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  criteria: {
    price: "Fiyat/performans",
    quantity: "Porsiyon",
    taste: "Lezzet",
  },
  summary: {
    empty: "Henüz değerlendirme yok",
    emptyHint: "Denedin mi? Nasıldı, bize anlat!",
    fromCount: plural({
      one: "{count} değerlendirmeden",
      other: "{count} değerlendirmeden",
    }),
    count: plural({
      one: "{count} değerlendirme",
      other: "{count} değerlendirme",
    }),
    mensaCount: plural({
      one: ", {count} değerlendirme",
      other: ", {count} değerlendirme",
    }),
    showMore: "Daha fazla göster",
    showLess: "Daha az göster",
    byMensa: "Yemekhaneye göre",
    recent: "Son sunumlar",
    comments: "Yorumlar",
    report: "Bildir",
  },
  likes: {
    label: "Beğen",
    labelCount: "Beğen ({count})",
    own: plural({
      one: "Senin yorumun, {count} beğeni",
      other: "Senin yorumun, {count} beğeni",
    }),
    failed: "İşlem başarısız oldu",
  },
  button: {
    rate: "Şimdi değerlendir",
    change: "Değerlendirmeyi değiştir",
    loading: "Yükleniyor...",
  },
  dialog: {
    title: "Yemeği değerlendir",
    description: "Nasıldı? Yıldızların herkesin seçim yapmasına yardımcı olur.",
    overall: "Genel puan *",
    comment: "Yorum (isteğe bağlı)",
    commentPlaceholder: "Çok lezzetliydi ama...",
    commentHint:
      "Yorumlar isimsiz görünür. Onları okuyor, hakaret içeren veya uygunsuz olanları kaldırıyoruz.",
    existing: "{date} tarihli değerlendirmen",
    delete: "Değerlendirmeyi sil",
    confirmDelete: "Değerlendirmeni gerçekten silmek istiyor musun?",
    cancel: "İptal",
    save: "Değerlendirmeyi kaydet",
    saving: "Kaydediliyor...",
    saved: "Değerlendirme kaydedildi",
    saveFailed: "Değerlendirme kaydedilemedi",
    deleted: "Değerlendirme silindi",
    deleteFailed: "Değerlendirme silinemedi",
  },
  stars: {
    star: plural({ one: "{count} yıldız", other: "{count} yıldız" }),
    moods: {
      1: "Pek değil",
      2: "İdare eder",
      3: "Gayet iyi",
      4: "Lezzetli",
      5: "Mükemmel",
    },
  },
  report: {
    title: "Yorumu bildir",
    intro: "Yorum, biz inceleyene kadar hemen gizlenir.",
    question: "Neden bildiriyorsun?",
    reasons: {
      illegal: "Yasa dışı içerik (ör. suç teşkil eden)",
      hate: "Hakaret, nefret veya kışkırtma",
      personal: "Kişisel veriler veya bir kişi hakkında bilgiler",
      spam: "Spam veya reklam",
      other: "Başka bir şey",
    },
    note: "Gerekçe",
    optional: "(isteğe bağlı)",
    notePlaceholder: "Bu yorumda yanlış olan ne?",
    cancel: "İptal",
    submit: "Bildir",
    thanks:
      "Bildirimin için teşekkürler. Yorum, biz inceleyene kadar gizli kalacak.",
    failed: "İşlem başarısız oldu. Lütfen tekrar dene.",
  },
  mealActions: {
    favorite: "Kaydet",
    favorited: "Kaydedildi",
    favoriteAdded: "Favorilere eklendi",
    favoriteRemoved: "Favorilerden çıkarıldı",
    share: "Paylaş",
    linkCopied: "Bağlantı kopyalandı",
    copyFailed: "Kopyalanamadı",
  },
} satisfies Messages["rating"];
