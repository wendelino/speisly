import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "{price} €",
  noPrice: "–",
  description: {
    prices: "Fiyatlar: Öğrenci {student}, Personel {staff}, Misafir {guest}.",
    rating: plural({
      one: "Puan: 5 üzerinden {avg} yıldız ({count} değerlendirme).",
      other: "Puan: 5 üzerinden {avg} yıldız ({count} değerlendirme).",
    }),
  },
  extras: "Yanında",
  original: "Orijinal: {name}",
  tabs: {
    label: "Yemek ayrıntıları",
    ratings: "Değerlendirmeler",
    ingredients: "İçerikler",
    ingredientsShort: "İçerik",
    history: "Sunum geçmişi",
    historyShort: "Geçmiş",
    count: plural({ one: "{count} kayıt", other: "{count} kayıt" }),
  },
  prices: {
    student: "Öğrenci",
    staff: "Personel",
    guest: "Misafir",
    none: "fiyat belirtilmemiş",
  },
  ingredients: {
    empty: "İçerik bilgisi yok.",
    disclaimer:
      "Bilgiler garanti edilmez. Geçerli olan yemekhanedeki duyurulardır – alerji veya intoleransın varsa emin olmak için yerinde sor.",
    moreInfo: "Katkı maddeleri ve alerjenler hakkında daha fazla bilgi",
  },
  history: {
    empty: "Henüz sunum verisi yok",
    servings: plural({ one: "sunum", other: "sunum" }),
    mensas: plural({ one: "yemekhane", other: "yemekhane" }),
    last: "son kez",
    firstServed: "İlk kez: {date}",
    times: "{count}×",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({
      one: "· {count} değerlendirme · {price}",
      other: "· {count} değerlendirme · {price}",
    }),
    noRatings: "Henüz değerlendirme yok · {price}",
  },
} satisfies Messages["meal"];
