/**
 * Mensa-Infos: Öffnungsstatus neben dem Mensa-Namen (meal/mensa-status.astro)
 * und Info-Drawer (meal/mensa-info-drawer.tsx). Im Browser gebraucht, daher
 * in CLIENT_NAMESPACES.
 */
export default {
  status: {
    open: "Geöffnet",
    /** höchstens 45 Minuten bis Schluss */
    soon: "Schließt um {time}",
    /** heute noch nicht geöffnet */
    before: "Öffnet um {time}",
    /** heute schon geschlossen */
    after: "Geschlossen",
    closed: "Heute geschlossen",
    /** an einem anderen Tag als heute, ohne Öffnungszeit */
    closedOnDay: "Geschlossen",
    range: "{from}–{to}",
    until: "bis {time}",
    /** hinter dem Status, nur für Screenreader */
    moreInfo: "Infos und Öffnungszeiten",
  },
  drawer: {
    description: "Adresse und Öffnungszeiten",
    address: "Adresse",
    hours: "Öffnungszeiten",
    hotFood: "Warme Gerichte",
    hotFoodFrom: "ab {time}",
    cafebar: "Cafébar",
    cafebarLocation: {
      groundFloor: "Erdgeschoss",
      merseburg: "2. OG, Hg/A",
    },
    closed: "geschlossen",
    today: "Heute",
    note: "Die Zeiten gelten in der Vorlesungszeit. Schließungen, etwa im Sommer, kündigt das Studentenwerk gesondert an.",
    website: "Seite beim Studentenwerk",
    maps: "In Google Maps anzeigen",
  },
};
