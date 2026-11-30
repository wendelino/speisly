import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtre",
    removeMensen: "Yemekhane filtresini kaldır",
    removeExcluded: "İçerik filtresini kaldır",
    removeDiet: "“{diet}” filtresini kaldır",
    onlyDiet: "Sadece {diet}",
    mensaChip: plural({ one: "{count} yemekhane", other: "{count} yemekhane" }),
    excludedChip: plural({
      one: "{count} içerik hariç",
      other: "{count} içerik hariç",
    }),
  },
  dialog: {
    title: "Filtre",
    description:
      "Beslenme şeklini, sıralamayı, hariç tutulacak içerikleri ve favori yemekhanelerini seç.",
    diet: "Beslenme",
    dietAll: "Hepsi",
    sort: "Sıralama",
    sorts: {
      default: "Varsayılan",
      priceAsc: "Önce en ucuz",
      priceDesc: "Önce en pahalı",
      rating: "En iyi puan",
    },
    excluded: {
      title: "İçerikleri hariç tut",
      none: "Alerjenler, domuz eti, alkol…",
      without: "{list} hariç",
      separator: ", ",
      description:
        "Seçilen içeriklerden birini içeren yemekler menüden kaybolur.",
      allergens: "Alerjenler",
      more: "Diğer içerikler",
      disclaimer:
        "Bilgiler Studentenwerk Halle etiketlemesine dayanır ve garanti edilmez: Filtre bir güvence ya da helal veya koşer sertifikası değildir. Emin değilsen yemekhanede sor.",
      reset: "Sıfırla",
      done: "Tamam",
    },
    mensen: {
      title: "Yemekhaneler",
      none: "Seçim yok = tüm yemekhaneler",
      selected: plural({
        one: "{count} seçili",
        other: "{count} seçili",
      }),
      selectAll: "Tümünü seç",
      deselectAll: "Seçimi kaldır",
    },
  },
} satisfies Messages["filter"];
