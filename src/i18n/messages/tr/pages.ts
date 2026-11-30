import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "Favoriler",
    description: "Favori yemeklerin ve ne zaman tekrar çıkacakları.",
    heading: "Favorilerin",
    intro:
      "Yemekleri kendi sayfalarındaki kalple kaydet. Burada ne zaman tekrar çıkacaklarını görürsün.",
    pushTitle: "Bildirimler",
    pushText: "Bir favorin menüdeyse sana bir akşam önceden haber veririz.",
    loading: "Favoriler yükleniyor…",
    remove: "Favorilerden çıkar",
    script: {
      empty: "Henüz favori yok. Bir yemekte “Kaydet” düğmesine dokun.",
      loadFailed: "Favoriler yüklenemedi. Çevrimiçi misin?",
      next: "{day} · {mensen}",
      notPlanned: "Şu an planlanmadı",
      notPlannedLast: "Şu an planlanmadı · son: {day}",
      enable: "Etkinleştir",
      disable: "Devre dışı bırak",
      pushUnsupported:
        "Tarayıcın bildirimleri desteklemiyor. iPhone'da Speisly'yi ana ekrana eklersen çalışır.",
      pushBlocked:
        "Bildirimler tarayıcıda engellenmiş. Site ayarlarından izin ver.",
      pushActive: "Etkin: Bir favorin menüdeyse bir akşam önceden mesaj gelir.",
    },
  },
  myData: {
    title: "Verilerim",
    description:
      "Speisly'deki değerlendirmelerin, yorumların, beğenilerin ve favorilerin – görüntüle, dışa aktar veya sil.",
    heading: "Verilerim",
    intro:
      "Speisly'nin bu tarayıcı için kaydettiği her şey. Hesap yok: Seni yalnızca bir çerezle tanıyoruz.",
    favoritesTitle: "Favoriler ve bildirimler",
    favoritesHint: "Kaydettiğin yemekler",
    priceTitle: "Fiyatlarım",
    priceText:
      "Hangi fiyatları ödüyorsun? Menü ve sıralama bunları kullanır. Yalnızca bu tarayıcıda kaydedilir.",
    ratings: "Değerlendirmeler",
    loading: "Verilerin yükleniyor…",
    likes: "Beğeniler",
    exportTitle: "Verileri dışa aktar",
    exportText:
      "Yukarıda gösterilen her şeyi, favorilerin dahil, JSON dosyası olarak indirir.",
    exportButton: "JSON olarak indir",
    deleteTitle: "Tüm verilerimi sil",
    deleteText:
      "Değerlendirmelerini ve yorumlarını, beğenilerini, favorilerini ve bu cihazdaki bildirimleri siler. Bu işlem geri alınamaz.",
    deleteAll: "Hepsini sil",
    deleteConfirm: "Evet, kalıcı olarak sil",
    cancel: "İptal",
    browserNote:
      "Verilerin bu tarayıcıya bağlı. Başka bir tarayıcıda, gizli pencerede veya çerezleri sildikten sonra onlarsız başlarsın.",
    edit: "Düzenle",
    remove: "Sil",
    script: {
      status: {
        pending: "İnceleniyor",
        approved: "Yayında",
        rejected: "Yayınlanmadı",
      },
      statusLikes: plural({
        one: "{status} · {count} beğeni",
        other: "{status} · {count} beğeni",
      }),
      noFavorites: "Henüz kaydedilmiş yemek yok",
      favoritesCount: plural({
        one: "{count} yemek kaydedildi",
        other: "{count} yemek kaydedildi",
      }),
      editLabel: "{meal}: Değerlendirmeyi düzenle",
      removeLabel: "{meal}: Değerlendirmeyi sil",
      confirmRemove: "Gerçekten silinsin mi?",
      retry: "Hata – tekrar dene?",
      noRatings: "Henüz hiçbir şeyi değerlendirmedin.",
      loadFailed: "Verilerin yüklenemedi. Çevrimiçi misin?",
      since: "Kayıt tarihi: {date}.",
      deleted: "Her şey silindi.",
      exportNote:
        "Speisly'nin bu tarayıcının takma adlı kimliği için kaydettiği veriler.",
    },
  },
  contact: {
    title: "İletişim",
    description: "Sorun, fikrin veya bulduğun bir hata mı var? Bize yaz.",
    heading: "Bize yaz",
    intro:
      "Sorun, fikrin veya bulduğun bir hata mı var? Sana en kısa sürede dönüş yapacağız.",
  },
  feedback: {
    title: "Geri bildirim",
    description:
      "Speisly'de neyi sevdiğini ve neyi daha iyi yapabileceğimizi anlat.",
    heading: "Speisly'yi nasıl buldun?",
    intro:
      "Neyi sevdiğini veya neyi daha iyi yapabileceğimizi anlat. Bunun için ad ya da e-posta adresi gerekmez.",
  },
  form: {
    email: "E-posta adresin",
    emailPlaceholder: "e-postan@ornek.com",
    contactMessage: "Mesajın",
    feedbackMessage: "Ne düşünüyorsun?",
    contactPlaceholder:
      "Aklındakini yazman yeterli. Seni dinlemekten mutluluk duyarız!",
    feedbackPlaceholder: "Yükleme süreleri harika! Ama ...",
    consent: "{link} metnini okudum ve verilerimin işlenmesini kabul ediyorum.",
    privacyLink: "Gizlilik Politikası",
    submitContact: "Gönder",
    submitFeedback: "Geri bildirimi gönder",
    sending: "Gönderiliyor...",
    successContact:
      "Teşekkürler! Mesajını aldık, en kısa sürede dönüş yapacağız.",
    successFeedback: "Geri bildirimin için teşekkürler!",
    script: {
      emailMissing: "E-posta adresin eksik.",
      emailInvalid: "Bu geçerli bir e-posta adresine benzemiyor.",
      messageTooShort: "Lütfen en az {min} karakter yaz.",
      consentMissing: "Lütfen Gizlilik Politikasını onayla.",
    },
  },
  offline: {
    title: "Çevrimdışı",
    heading: "Şu an bağlantı yok",
    description:
      "Bu sayfa henüz kaydedilmemişti. Bağlantın geri gelince devam edebilirsin.",
    toPlan: "Menüye git",
    available: "Çevrimdışı kullanılabilir:",
    banner: "Çevrimdışı – en son yüklenen hâlini görüyorsun",
    script: {
      home: "Ana sayfa (en son yüklenen)",
    },
  },
} satisfies Messages["pages"];
