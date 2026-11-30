import type { Messages } from "@/i18n/types";

export default {
  title: "Uygulama olarak Speisly",
  descriptionIos:
    "Speisly'yi ana ekranına ekle – menü tek dokunuşla açılır, tam ekran ve gerçek bir uygulama gibi.",
  descriptionAndroid:
    "Speisly'yi ana ekranına ekle – menü tek dokunuşla açılır, tam ekran ve gerçek bir uygulama gibi.",
  native: "Tek dokunuş yeterli – Speisly uygulama olarak ana ekranına eklenir.",
  later: "Sonra",
  install: "Yükle",
  gotIt: "Anladım",
  openElsewhere:
    "Bu tarayıcıda maalesef olmuyor. {host} adresini {browser} ile aç – orada nasıl yapılacağını gösteriyoruz.",
  copyLink: "Bağlantıyı kopyala",
  linkCopied: "Bağlantı kopyalandı!",
  keys: {
    share: "Paylaş",
    addHome: "Ana Ekrana Ekle",
    add: "Ekle",
    installApp: "Uygulamayı yükle",
    addStart: "Ana ekrana ekle",
    install: "Yükle",
    addPageTo: "Sayfayı şuraya ekle",
    startScreen: "Ana ekran",
  },
  steps: {
    safariShareTablet:
      "Sağ üstte adres çubuğunun yanındaki {share} düğmesine dokun.",
    safariSharePhone:
      "Altta {share} düğmesine dokun (iOS 26 ve sonrasında önce {more} düğmesine).",
    safariAddHome: "Biraz aşağı kaydır ve {addHome} seçeneğini seç.",
    tapAddTopRight: "Sağ üstte {add} düğmesine dokun – bitti!",
    chromeShare: "Sağ üstte adres çubuğundaki {share} düğmesine dokun.",
    edgeShare: "Altta önce {more}, sonra {share} düğmesine dokun.",
    firefoxShare: "Sağ altta önce {menu}, sonra {share} düğmesine dokun.",
    chooseAddHome: "{addHome} seçeneğini seç.",
    tapAdd: "{add} düğmesine dokun – bitti!",
    tapMenu: "{menu} düğmesine dokun.",
    tapMenuTopRight: "Sağ üstte {menu} düğmesine dokun.",
    tapMenuBottom: "Altta {menu} düğmesine dokun.",
    tapMenuBottomRight: "Sağ altta {menu} düğmesine dokun.",
    chooseInstallApp: "{installApp} veya {addStart} seçeneğini seç.",
    confirmInstall: "{install} ile onayla – bitti!",
    samsungChoose: "Önce {addPageTo}, sonra {startScreen} seçeneğini seç.",
    firefoxChoose: "{install} veya {addStart} seçeneğini seç.",
    confirmAdd: "{add} ile onayla – bitti!",
    openMenu: "Tarayıcının menüsünü aç.",
    chooseAddStart: "{addStart} veya {installApp} seçeneğini seç.",
    confirm: "Onayla – bitti!",
  },
} satisfies Messages["install"];
