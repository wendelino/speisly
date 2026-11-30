/**
 * Allgemeine Bedienelemente (components/ui): Dialoge, Ladezustand, Sterne.
 * Im Browser gebraucht (React-Dialoge), daher in CLIENT_NAMESPACES.
 */
export default {
  close: "Schließen",
  loading: "Laden...",
  confirm: {
    /** Titel für Screenreader, wenn der Dialog keinen eigenen hat */
    title: "Bestätigung",
    cancel: "Abbrechen",
    ok: "OK",
  },
  /** Sterne-Anzeige (stars.astro): „4,3 von 5 Sternen“ */
  stars: "{rating} von 5 Sternen",
};
