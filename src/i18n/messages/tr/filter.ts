import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "Filtre",
    removeMensen: "Yemekhane filtresini kaldır",
    removeAllergens: "Alerjen filtresini kaldır",
    removeDiet: "“{diet}” filtresini kaldır",
    onlyDiet: "Sadece {diet}",
    mensaChip: plural({ one: "{count} yemekhane", other: "{count} yemekhane" }),
    allergenChip: plural({
      one: "{count} alerjen hariç",
      other: "{count} alerjen hariç",
    }),
  },
  dialog: {
    title: "Filtre",
    description:
      "Beslenme şeklini, alerjenleri, sıralamayı ve favori yemekhanelerini seç.",
    diet: "Beslenme",
    dietAll: "Hepsi",
    sort: "Sıralama",
    sorts: {
      default: "Varsayılan",
      priceAsc: "Önce en ucuz",
      priceDesc: "Önce en pahalı",
      rating: "En iyi puan",
    },
    allergens: {
      title: "Alerjenleri gizle",
      none: "Hiçbiri gizlenmedi",
      without: "{list} hariç",
      separator: ", ",
      disclaimer:
        "Seçilen alerjenlerden birini içeren yemekler menüden kaybolur. Bilgiler Studentenwerk Halle verilerine dayanır ve garanti edilmez: Filtre bir güvence değildir. Emin değilsen yemekhanede sor.",
      reset: "Alerjenleri sıfırla",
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
