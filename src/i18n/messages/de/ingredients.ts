/**
 * Kennzeichnungen des Studentenwerks (Inhaltsstoffe, Zusatzstoffe,
 * Allergene) für die Detailseite, nur auf dem Server
 */
export default {
  /**
   * Kennzeichnungen des Studentenwerks (`Code:Bezeichnung` in
   * `mensa_meal.ingredients`) nach Code. Deutsch zeigt immer die
   * Bezeichnung aus den Daten, diese Liste ist die Vorlage für die
   * Übersetzungen. Unbekannte Codes zeigen die Bezeichnung aus den Daten
   * (lib/allergens.ts, `ingredientName`).
   */
  codes: {
    "1": "mit Farbstoff",
    "2": "mit Konservierungsstoff",
    "3": "mit Antioxidationsmittel",
    "4": "mit Geschmacksverstärker",
    "5": "geschwefelt",
    "6": "geschwärzt",
    "7": "mit Phosphat",
    "12": "alkoholhaltig",
    "15": "mit Süßungsmittel(n)",
    "45": "Schwein",
    "46": "Rind",
    "47": "Geflügel",
    "48": "Fisch",
    "49": "Wild",
    "50": "fleischlos",
    "51": "vegetarisch",
    "52": "vegan",
    "53": "Sprint-Menü",
    "54": "Asiatisch",
    "56": "Lamm",
    "59": "mit Honig",
    "61": "aus Fleischstücken zusammengefügt",
    "62": "aus Fischstücken zusammengefügt",
    "63": "mit Flüssigwürze",
    "65": "mit Gelatine",
    "66": "mit mikrobiellem Lab",
    "67": "mit tierischem Lab",
    "68": "mit Karmin E120",
    "76": "mit Wasserzusatz",
    A1: "enthält Weizengluten",
    A2: "enthält Roggengluten",
    A3: "enthält Hafergluten",
    A4: "enthält Gerstengluten",
    A5: "enthält Dinkelgluten",
    B: "enthält Krebstiere",
    C: "enthält Ei",
    D: "enthält Erdnüsse",
    E: "enthält Soja",
    F: "enthält Milch (einschließlich Laktose)",
    G1: "enthält Haselnuss",
    G2: "enthält Mandeln",
    G3: "enthält Walnuss",
    G4: "enthält Cashewkerne",
    G5: "enthält Pekannuss",
    G6: "enthält Pistazien",
    G7: "enthält Macadamianuss",
    H: "enthält Sellerie",
    I: "enthält Senf",
    J: "enthält Sesam",
    K: "enthält Schwefeldioxid/Sulfite (über 10 mg/kg)",
    L: "enthält Lupine",
    M: "enthält Weichtiere",
    N: "enthält Fisch",
  },
  /** Label der Daten „Unbekannt“ */
  unknown: "Unbekannt",
};
