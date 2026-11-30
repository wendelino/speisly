import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Martin-Luther-Universität Halle-Wittenberg yemekhanelerinin güncel menüleri",
    keywords: "Yemek menüsü,Yemekhane,Mensa,MLU,Halle,Yemek,Speisly",
    logoAlt: "Speisly logosu",
    manifestDescription:
      "Speisly - Martin-Luther-Universität Halle-Wittenberg yemekhane menüsü",
  },
  header: {
    home: "Speisly – ana sayfaya",
    nav: "Diğer sayfalar",
    feedback: "Geri bildirim",
    myData: "Verilerim",
  },
  language: {
    label: "Dil",
    choose: "Dil seç",
    suggestion: "Speisly Türkçe olarak da mevcut.",
    switch: "Değiştir",
    dismiss: "Kapat",
    legalOnlyEnglish: "Bu metin yalnızca Almanca ve İngilizce olarak mevcut.",
  },
  footer: {
    nav: "Alt bilgi",
    plan: "Menü",
    contact: "İletişim",
    feedback: "Geri bildirim",
    privacy: "Gizlilik",
    imprint: "Künye",
    tagline:
      "Halle'deki yemekhanelerin menüleri – hızlı, derli toplu ve sizin değerlendirmelerinizle.",
    missingTitle: "Eksik bir şey mi var?",
    missingText:
      "Speisly hâlâ geliştiriliyor ve sürekli daha iyi oluyor. Her fikre seviniriz!",
    giveFeedback: "Geri bildirim ver",
    disclaimer:
      "Tüm bilgiler, özellikle yemekler, fiyatlar, içerikler ve alerjenler konusunda garanti edilmez. Veriler Studentenwerk Halle tarafından sağlanır; geçerli olan yemekhanedeki duyurulardır.",
    madeWithBefore: "Halle'deki öğrenciler için",
    love: "sevgi",
    madeWithAfter: "ile yapıldı",
  },
  back: "Geri",
  notFound: {
    title: "Sayfa bulunamadı",
    heading: "Burada tabak boş",
    description:
      "Bu sayfa maalesef yok (artık). Belki yemeğini menüde bulursun?",
    toPlan: "Menüye git",
  },
} satisfies Messages["common"];
