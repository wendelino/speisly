import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "Vegan",
    veggie: "Vejetaryen",
    meat: "Et",
    fish: "Balık",
    notVeggie: "Hayvansal peynir mayası",
  },
  allergens: {
    A: {
      label: "Glüten",
      hint: "Buğday, çavdar, arpa, yulaf, spelt buğdayı",
    },
    B: { label: "Kabuklular", hint: "" },
    C: { label: "Yumurta", hint: "" },
    D: { label: "Yer fıstığı", hint: "" },
    E: { label: "Soya", hint: "" },
    F: { label: "Süt", hint: "laktoz dahil" },
    G: { label: "Sert kabuklu yemişler", hint: "Badem, ceviz, kaju, …" },
    H: { label: "Kereviz", hint: "" },
    I: { label: "Hardal", hint: "" },
    J: { label: "Susam", hint: "" },
    K: { label: "Sülfitler", hint: "" },
    L: { label: "Acı bakla (lupin)", hint: "" },
    M: { label: "Yumuşakçalar", hint: "" },
    N: { label: "Balık", hint: "" },
  },
  exclusions: {
    "45": { label: "Domuz eti", hint: "" },
    "46": { label: "Sığır eti", hint: "" },
    "12": { label: "Alkol", hint: "" },
    "65": { label: "Jelatin", hint: "çoğunlukla domuzdan" },
  },
} satisfies Messages["food"];
