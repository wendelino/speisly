import type { Messages } from "@/i18n/types";

export default {
  generic: "Qualcosa è andato storto. Riprova.",
  failed: "Non ha funzionato",
  failedLater: "Non ha funzionato. Riprova più tardi.",
  rateLimit: "Un po’ troppo veloce. Riprova tra qualche minuto.",
  rating: {
    noConsent: "Le valutazioni sono possibili solo con il consenso ai cookie",
    saveFailed: "Errore nel salvare la valutazione",
    deleteFailed: "Errore nell’eliminare la valutazione",
    notFound: "Nessuna valutazione trovata",
    created: "Valutazione creata",
    updated: "Valutazione aggiornata",
    deleted: "Valutazione eliminata",
  },
  comment: {
    likeNoConsent: "Il “Mi piace” è possibile solo con il consenso ai cookie",
    likeOwn: "Non puoi mettere “Mi piace” al tuo commento",
    notFound: "Commento non trovato",
  },
} satisfies Messages["errors"];
