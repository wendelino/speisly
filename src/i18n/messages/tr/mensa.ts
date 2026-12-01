import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Şu an açık",
    soon: "Yakında kapanıyor",
    before: "{time}’de açılıyor",
    after: "Kapalı",
    closed: "Bugün kapalı",
    closedOnDay: "Kapalı",
    range: "{from}–{to}",
    until: "{time}’e kadar",
    moreInfo: "Bilgiler ve çalışma saatleri",
  },
  drawer: {
    description: "Adres ve çalışma saatleri",
    address: "Adres",
    hours: "Çalışma saatleri",
    hotFood: "Sıcak yemekler",
    hotFoodFrom: "{time} itibarıyla",
    cafebar: "Kafe bar",
    closed: "kapalı",
    today: "Bugün",
    note: "Saatler dönem içinde geçerlidir. Studentenwerk, örneğin yaz aylarındaki kapanışları ayrıca duyurur.",
    website: "Studentenwerk sayfası",
    maps: "Google Haritalar’da göster",
  },
} satisfies Messages["mensa"];
