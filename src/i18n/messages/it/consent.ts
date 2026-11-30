import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "Ti va un biscotto?",
    text: "Usiamo i cookie per salvare le tue valutazioni e offrirti un’esperienza migliore. Trovi maggiori informazioni nella nostra {link}.",
    privacyLink: "informativa sulla privacy",
    reject: "Rifiuta",
    accept: "Accetta",
    saved: "Impostazioni dei cookie salvate",
    updated: "Impostazioni dei cookie aggiornate",
  },
  required: {
    title: "Consenso necessario",
    text: "Per valutare i piatti ci serve il tuo consenso ai cookie.",
    open: "Apri impostazioni cookie",
  },
  change: "Modifica impostazioni cookie",
} satisfies Messages["consent"];
