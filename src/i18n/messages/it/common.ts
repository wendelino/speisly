import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "I menù aggiornati delle mense della Martin-Luther-Universität Halle-Wittenberg",
    keywords: "Menù,Mensa,MLU,Halle,Mense,Pranzo,Speisly",
    logoAlt: "Logo di Speisly",
    manifestDescription:
      "Speisly - Il menù delle mense della Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – vai alla home",
    nav: "Altre pagine",
    feedback: "Feedback",
    myData: "I miei dati",
  },
  language: {
    label: "Lingua",
    choose: "Scegli la lingua",
    suggestion: "Speisly è disponibile anche in italiano.",
    switch: "Cambia",
    dismiss: "Chiudi",
    legalOnlyEnglish:
      "Questo testo è disponibile solo in tedesco e in inglese.",
  },
  footer: {
    nav: "Piè di pagina",
    plan: "Menù",
    contact: "Contatti",
    feedback: "Feedback",
    privacy: "Privacy",
    imprint: "Note legali",
    tagline:
      "I menù delle mense di Halle: veloci, chiari e con le vostre valutazioni.",
    missingTitle: "Ti manca qualcosa?",
    missingText:
      "Speisly è ancora in sviluppo e migliora di continuo. Ogni idea è benvenuta!",
    giveFeedback: "Lascia un feedback",
    disclaimer:
      "Tutte le informazioni sono senza garanzia, in particolare su piatti, prezzi, ingredienti e allergeni. I dati provengono dallo Studentenwerk Halle; fanno fede gli avvisi esposti in mensa.",
    madeWithBefore: "Fatto con",
    love: "amore",
    madeWithAfter: "per gli studenti di Halle",
  },
  back: "Indietro",
  notFound: {
    title: "Pagina non trovata",
    heading: "Qui il piatto è vuoto",
    description:
      "Questa pagina purtroppo non esiste (più). Forse trovi il tuo piatto nel menù?",
    toPlan: "Vai al menù",
  },
} satisfies Messages["common"];
