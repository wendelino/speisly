import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "Favoris",
    description: "Tes plats préférés et quand ils reviennent au menu.",
    heading: "Tes favoris",
    intro:
      "Enregistre des plats avec le cœur sur leur page. Ici, tu vois quand ils reviennent au menu.",
    pushTitle: "Notifications",
    pushText: "On te prévient la veille au soir quand un favori est au menu.",
    loading: "Chargement des favoris…",
    remove: "Retirer des favoris",
    script: {
      empty: "Pas encore de favoris. Sur un plat, appuie sur « Enregistrer ».",
      loadFailed: "Impossible de charger les favoris. Es-tu en ligne ?",
      next: "{day} · {mensen}",
      notPlanned: "Pas prévu pour l’instant",
      notPlannedLast: "Pas prévu pour l’instant · dernière fois : {day}",
      enable: "Activer",
      disable: "Désactiver",
      pushUnsupported:
        "Ton navigateur ne prend pas en charge les notifications. Sur iPhone, ça marche si tu ajoutes Speisly à ton écran d’accueil.",
      pushBlocked:
        "Les notifications sont bloquées dans ton navigateur. Autorise-les dans les paramètres du site.",
      pushActive:
        "Activé : tu reçois un message la veille au soir quand un favori est au menu.",
    },
  },
  myData: {
    title: "Mes données",
    description:
      "Tes avis, commentaires, « J’aime » et favoris sur Speisly – à consulter, exporter ou supprimer.",
    heading: "Mes données",
    intro:
      "Tout ce que Speisly a enregistré pour ce navigateur. Il n’y a pas de compte : on te reconnaît uniquement grâce à un cookie.",
    favoritesTitle: "Favoris et notifications",
    favoritesHint: "Tes plats enregistrés",
    priceTitle: "Mes prix",
    priceText:
      "Quels prix paies-tu ? Le menu et le tri les utiliseront. Enregistré uniquement dans ce navigateur.",
    ratings: "Avis",
    loading: "Chargement de tes données…",
    likes: "« J’aime »",
    exportTitle: "Exporter les données",
    exportText:
      "Télécharge tout ce qui est affiché ci-dessus dans un fichier JSON, favoris compris.",
    exportButton: "Télécharger en JSON",
    deleteTitle: "Supprimer toutes mes données",
    deleteText:
      "Supprime tes avis et commentaires, tes « J’aime », tes favoris et les notifications sur cet appareil. Cette action est irréversible.",
    deleteAll: "Tout supprimer",
    deleteConfirm: "Oui, supprimer définitivement",
    cancel: "Annuler",
    browserNote:
      "Tes données sont liées à ce navigateur. Dans un autre navigateur, en navigation privée ou après avoir supprimé les cookies, tu repars de zéro.",
    edit: "Modifier",
    remove: "Supprimer",
    script: {
      status: {
        pending: "En cours de vérification",
        approved: "Publié",
        rejected: "Non publié",
      },
      statusLikes: plural({
        one: "{status} · {count} « J’aime »",
        other: "{status} · {count} « J’aime »",
      }),
      noFavorites: "Aucun plat enregistré pour l’instant",
      favoritesCount: plural({
        one: "{count} plat enregistré",
        other: "{count} plats enregistrés",
      }),
      editLabel: "{meal} : modifier l’avis",
      removeLabel: "{meal} : supprimer l’avis",
      confirmRemove: "Vraiment supprimer ?",
      retry: "Erreur – réessayer ?",
      noRatings: "Tu n’as encore rien noté.",
      loadFailed: "Impossible de charger tes données. Es-tu en ligne ?",
      since: "Enregistré depuis le {date}.",
      deleted: "Tout a été supprimé.",
      exportNote:
        "Données que Speisly a enregistrées sous l’identifiant pseudonyme de ce navigateur.",
    },
  },
  contact: {
    title: "Contact",
    description: "Des questions, des idées ou un bug à signaler ? Écris-nous.",
    heading: "Écris-nous",
    intro:
      "Des questions, des idées ou un bug à signaler ? On te répond au plus vite.",
  },
  feedback: {
    title: "Feedback",
    description:
      "Dis-nous ce qui te plaît dans Speisly et ce qu’on peut améliorer.",
    heading: "Que penses-tu de Speisly ?",
    intro:
      "Dis-nous ce qui te plaît ou ce qu’on peut améliorer. Pas besoin de nom ni d’adresse e-mail.",
  },
  form: {
    email: "Ton adresse e-mail",
    emailPlaceholder: "ton.email@exemple.fr",
    contactMessage: "Ton message",
    feedbackMessage: "Qu’en penses-tu ?",
    contactPlaceholder:
      "Écris-nous simplement ce que tu as sur le cœur. On t’écoute !",
    feedbackPlaceholder: "Je trouve les temps de chargement super ! Mais...",
    consent: "J’ai lu la {link} et j’accepte le traitement de mes données.",
    privacyLink: "politique de confidentialité",
    submitContact: "Envoyer",
    submitFeedback: "Envoyer le feedback",
    sending: "Envoi en cours...",
    successContact:
      "Merci ! Nous avons bien reçu ton message et te répondrons bientôt.",
    successFeedback: "Merci pour ton feedback !",
    script: {
      emailMissing: "Il manque ton adresse e-mail.",
      emailInvalid: "Ça ne ressemble pas à une adresse e-mail valide.",
      messageTooShort: "Écris au moins {min} caractères, s’il te plaît.",
      consentMissing: "Merci d’accepter la politique de confidentialité.",
    },
  },
  offline: {
    title: "Hors ligne",
    heading: "Pas de réseau",
    description:
      "Cette page n’a pas encore été enregistrée. Dès que tu retrouves du réseau, ça repart.",
    toPlan: "Voir le menu",
    available: "Disponible hors ligne :",
    banner: "Hors ligne – tu vois la dernière version chargée",
    script: {
      home: "Accueil (dernier chargement)",
    },
  },
} satisfies Messages["pages"];
