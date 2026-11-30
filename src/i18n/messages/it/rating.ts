import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  criteria: {
    price: "Qualità-prezzo",
    quantity: "Quantità",
    taste: "Gusto",
  },
  summary: {
    empty: "Ancora nessuna valutazione",
    emptyHint: "L’hai già provato? Dicci com’era!",
    fromCount: plural({
      one: "su {count} valutazione",
      other: "su {count} valutazioni",
    }),
    count: plural({
      one: "{count} valutazione",
      other: "{count} valutazioni",
    }),
    mensaCount: plural({
      one: ", {count} valutazione",
      other: ", {count} valutazioni",
    }),
    showMore: "Mostra di più",
    showLess: "Mostra di meno",
    byMensa: "Per mensa",
    recent: "Ultime date",
    comments: "Commenti",
    report: "Segnala",
  },
  likes: {
    label: "Mi piace",
    labelCount: "Mi piace ({count})",
    own: plural({
      one: "Il tuo commento, {count} “Mi piace”",
      other: "Il tuo commento, {count} “Mi piace”",
    }),
    failed: "Non ha funzionato",
  },
  button: {
    rate: "Valuta ora",
    change: "Modifica valutazione",
    loading: "Caricamento...",
  },
  dialog: {
    title: "Valuta il piatto",
    description: "Com’era? Le tue stelle aiutano tutti a scegliere.",
    overall: "Valutazione complessiva *",
    comment: "Commento (facoltativo)",
    commentPlaceholder: "Era buonissimo, però...",
    commentHint:
      "I commenti appaiono senza nome. Li leggiamo e rimuoviamo ciò che è offensivo o inappropriato.",
    existing: "La tua valutazione del {date}",
    delete: "Elimina valutazione",
    confirmDelete: "Vuoi davvero eliminare la tua valutazione?",
    cancel: "Annulla",
    save: "Salva valutazione",
    saving: "Salvataggio...",
    saved: "Valutazione salvata",
    saveFailed: "Errore nel salvare la valutazione",
    deleted: "Valutazione eliminata",
    deleteFailed: "Errore nell’eliminare la valutazione",
  },
  stars: {
    star: plural({ one: "{count} stella", other: "{count} stelle" }),
    moods: {
      1: "Mah",
      2: "Così così",
      3: "Niente male",
      4: "Buonissimo",
      5: "Eccellente",
    },
  },
  report: {
    title: "Segnala commento",
    intro:
      "Il commento viene nascosto subito, finché non l’abbiamo controllato.",
    question: "Perché lo segnali?",
    reasons: {
      illegal: "Contenuto illegale (ad es. reato)",
      hate: "Insulti, odio o istigazione",
      personal: "Dati personali o informazioni su una persona",
      spam: "Spam o pubblicità",
      other: "Altro",
    },
    note: "Motivazione",
    optional: "(facoltativa)",
    notePlaceholder: "Cosa c’è che non va nel commento?",
    cancel: "Annulla",
    submit: "Segnala",
    thanks:
      "Grazie per la segnalazione. Il commento resta nascosto finché non l’abbiamo controllato.",
    failed: "Non ha funzionato. Riprova.",
  },
  mealActions: {
    favorite: "Salva",
    favorited: "Salvato",
    favoriteAdded: "Aggiunto ai preferiti",
    favoriteRemoved: "Rimosso dai preferiti",
    share: "Condividi",
    linkCopied: "Link copiato",
    copyFailed: "Impossibile copiare",
  },
} satisfies Messages["rating"];
