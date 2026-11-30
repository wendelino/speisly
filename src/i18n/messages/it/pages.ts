import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "Preferiti",
    description: "I tuoi piatti preferiti e quando tornano in menù.",
    heading: "I tuoi preferiti",
    intro:
      "Salva i piatti con il cuore sulla loro pagina. Qui vedi quando tornano in menù.",
    pushTitle: "Notifiche",
    pushText: "Ti avvisiamo la sera prima quando un preferito è in menù.",
    loading: "Caricamento preferiti…",
    remove: "Rimuovi dai preferiti",
    script: {
      empty: "Ancora nessun preferito. Tocca “Salva” su un piatto.",
      loadFailed: "Impossibile caricare i preferiti. Sei online?",
      next: "{day} · {mensen}",
      notPlanned: "Al momento non in menù",
      notPlannedLast: "Al momento non in menù · ultima volta {day}",
      enable: "Attiva",
      disable: "Disattiva",
      pushUnsupported:
        "Il tuo browser non supporta le notifiche. Su iPhone funzionano se aggiungi Speisly alla schermata Home.",
      pushBlocked:
        "Le notifiche sono bloccate nel browser. Consentile nelle impostazioni del sito.",
      pushActive:
        "Attive: la sera prima ricevi un messaggio quando un preferito è in menù.",
    },
  },
  myData: {
    title: "I miei dati",
    description:
      "Le tue valutazioni, commenti, “Mi piace” e preferiti su Speisly: visualizzali, esportali o eliminali.",
    heading: "I miei dati",
    intro:
      "Tutto ciò che Speisly ha salvato per questo browser. Non c’è un account: ti riconosciamo solo tramite un cookie.",
    favoritesTitle: "Preferiti e notifiche",
    favoritesHint: "I tuoi piatti salvati",
    priceTitle: "I miei prezzi",
    priceText:
      "Quali prezzi paghi? Menù e ordinamento useranno questi. Salvato solo in questo browser.",
    ratings: "Valutazioni",
    loading: "Caricamento dei tuoi dati…",
    likes: "“Mi piace”",
    exportTitle: "Esporta dati",
    exportText:
      "Scarica tutto ciò che vedi sopra come file JSON, inclusi i tuoi preferiti.",
    exportButton: "Scarica come JSON",
    deleteTitle: "Elimina tutti i miei dati",
    deleteText:
      "Elimina le tue valutazioni e i tuoi commenti, i tuoi “Mi piace”, i tuoi preferiti e le notifiche su questo dispositivo. L’operazione non si può annullare.",
    deleteAll: "Elimina tutto",
    deleteConfirm: "Sì, elimina definitivamente",
    cancel: "Annulla",
    browserNote:
      "I tuoi dati sono legati a questo browser. In un altro browser, in una finestra privata o dopo aver cancellato i cookie riparti senza.",
    edit: "Modifica",
    remove: "Elimina",
    script: {
      status: {
        pending: "In verifica",
        approved: "Pubblicato",
        rejected: "Non pubblicato",
      },
      statusLikes: plural({
        one: "{status} · {count} “Mi piace”",
        other: "{status} · {count} “Mi piace”",
      }),
      noFavorites: "Ancora nessun piatto salvato",
      favoritesCount: plural({
        one: "{count} piatto salvato",
        other: "{count} piatti salvati",
      }),
      editLabel: "{meal}: modifica valutazione",
      removeLabel: "{meal}: elimina valutazione",
      confirmRemove: "Eliminare davvero?",
      retry: "Errore – riprovare?",
      noRatings: "Non hai ancora valutato niente.",
      loadFailed: "Impossibile caricare i tuoi dati. Sei online?",
      since: "Salvati dal {date}.",
      deleted: "Tutto eliminato.",
      exportNote:
        "Dati che Speisly ha salvato per l’identificativo pseudonimo di questo browser.",
    },
  },
  contact: {
    title: "Contatti",
    description: "Domande, idee o hai trovato un errore? Scrivici.",
    heading: "Scrivici",
    intro:
      "Domande, idee o hai trovato un errore? Ti rispondiamo il prima possibile.",
  },
  feedback: {
    title: "Feedback",
    description:
      "Raccontaci cosa ti piace di Speisly e cosa possiamo migliorare.",
    heading: "Ti piace Speisly?",
    intro:
      "Raccontaci cosa ti piace o cosa possiamo migliorare. Non ti servono né nome né indirizzo email.",
  },
  form: {
    email: "Il tuo indirizzo email",
    emailPlaceholder: "tua.email@esempio.it",
    contactMessage: "Il tuo messaggio",
    feedbackMessage: "Cosa ne pensi?",
    contactPlaceholder:
      "Scrivici semplicemente quello che hai in mente. Ti ascoltiamo volentieri!",
    feedbackPlaceholder: "I tempi di caricamento sono ottimi! Però ...",
    consent: "Ho letto l’{link} e acconsento al trattamento dei miei dati.",
    privacyLink: "informativa sulla privacy",
    submitContact: "Invia",
    submitFeedback: "Invia feedback",
    sending: "Invio in corso...",
    successContact:
      "Grazie! Abbiamo ricevuto il tuo messaggio e ti risponderemo presto.",
    successFeedback: "Grazie per il tuo feedback!",
    script: {
      emailMissing: "Manca ancora il tuo indirizzo email.",
      emailInvalid: "Non sembra un indirizzo email valido.",
      messageTooShort: "Scrivi almeno {min} caratteri.",
      consentMissing: "Accetta l’informativa sulla privacy.",
    },
  },
  offline: {
    title: "Offline",
    heading: "Niente rete al momento",
    description:
      "Questa pagina non era ancora salvata. Appena torni online, si riparte.",
    toPlan: "Vai al menù",
    available: "Disponibile offline:",
    banner: "Offline – stai vedendo l’ultima versione caricata",
    script: {
      home: "Home (ultima versione caricata)",
    },
  },
} satisfies Messages["pages"];
