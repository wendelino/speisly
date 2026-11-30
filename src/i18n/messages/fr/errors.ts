import type { Messages } from "@/i18n/types";

export default {
  generic: "Un problème est survenu. Réessaie, s’il te plaît.",
  failed: "Ça n’a pas marché",
  failedLater: "Ça n’a pas marché. Réessaie plus tard.",
  rateLimit: "C’était un peu rapide. Réessaie dans quelques minutes.",
  rating: {
    noConsent: "Les avis ne sont possibles qu’avec ton accord pour les cookies",
    saveFailed: "Erreur lors de l’enregistrement de l’avis",
    deleteFailed: "Erreur lors de la suppression de l’avis",
    notFound: "Aucun avis trouvé",
    created: "Avis enregistré",
    updated: "Avis mis à jour",
    deleted: "Avis supprimé",
  },
  comment: {
    likeNoConsent:
      "Les « J’aime » ne sont possibles qu’avec ton accord pour les cookies",
    likeOwn: "Tu ne peux pas aimer ton propre commentaire",
    notFound: "Commentaire introuvable",
  },
} satisfies Messages["errors"];
