import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Açık",
    // ohne Endung an der Uhrzeit: Sie hinge davon ab, wie man die Zahl liest
    soon: "Kapanış: {time}",
    before: "Açılış: {time}",
    after: "Kapalı",
    closed: "Bugün kapalı",
    closedOnDay: "Kapalı",
    range: "{from}–{to}",
    until: "kapanış {time}",
    moreInfo: "Bilgiler ve çalışma saatleri",
  },
  drawer: {
    description: "Adres ve çalışma saatleri",
    address: "Adres",
    hours: "Çalışma saatleri",
    hotFood: "Sıcak yemekler",
    hotFoodFrom: "{time} itibarıyla",
    cafebar: "Kafe bar",
    cafebarLocation: {
      groundFloor: "zemin kat",
      merseburg: "2. kat, Hg/A",
    },
    closed: "kapalı",
    today: "Bugün",
    note: "Saatler dönem içinde geçerlidir. Studentenwerk, örneğin yaz aylarındaki kapanışları ayrıca duyurur.",
    website: "Studentenwerk sayfası",
    maps: "Google Haritalar’da göster",
  },
} satisfies Messages["mensa"];
