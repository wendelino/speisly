import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "Çerez ister misin?",
    text: "Değerlendirmelerini kaydetmek ve sana daha iyi bir deneyim sunmak için çerez kullanıyoruz. Daha fazla bilgi için: {link}.",
    privacyLink: "Gizlilik Politikası",
    reject: "Reddet",
    accept: "Kabul et",
    saved: "Çerez ayarları kaydedildi",
    updated: "Çerez ayarları güncellendi",
  },
  required: {
    title: "Onay gerekli",
    text: "Yemekleri değerlendirebilmen için çerezlere onay vermen gerekiyor.",
    open: "Çerez ayarlarını aç",
  },
  change: "Çerez ayarlarını değiştir",
} satisfies Messages["consent"];
