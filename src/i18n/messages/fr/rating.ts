import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  criteria: {
    price: "Rapport qualité-prix",
    quantity: "Quantité",
    taste: "Goût",
  },
  summary: {
    empty: "Pas encore d’avis",
    emptyHint: "Tu as goûté ? Dis-nous ce que tu en as pensé !",
    fromCount: plural({
      one: "sur {count} avis",
      other: "sur {count} avis",
    }),
    count: plural({ one: "{count} avis", other: "{count} avis" }),
    mensaCount: plural({
      one: ", {count} avis",
      other: ", {count} avis",
    }),
    showMore: "Afficher plus",
    showLess: "Afficher moins",
    byMensa: "Par cantine",
    recent: "Derniers services",
    comments: "Commentaires",
    report: "Signaler",
  },
  likes: {
    label: "J’aime",
    labelCount: "J’aime ({count})",
    own: plural({
      one: "Ton commentaire, {count} « J’aime »",
      other: "Ton commentaire, {count} « J’aime »",
    }),
    failed: "Ça n’a pas marché",
  },
  button: {
    rate: "Noter",
    change: "Modifier mon avis",
    loading: "Chargement...",
  },
  dialog: {
    title: "Noter le plat",
    description:
      "Ça t’a plu ? Tes étoiles aident tout le monde à faire son choix.",
    overall: "Note globale *",
    comment: "Commentaire (facultatif)",
    commentPlaceholder: "C’était super bon, mais...",
    commentHint:
      "Les commentaires s’affichent sans nom. Nous les relisons et retirons tout ce qui est insultant ou choquant.",
    existing: "Ton avis du {date}",
    delete: "Supprimer l’avis",
    confirmDelete: "Veux-tu vraiment supprimer ton avis ?",
    cancel: "Annuler",
    save: "Enregistrer l’avis",
    saving: "Enregistrement...",
    saved: "Avis enregistré",
    saveFailed: "Erreur lors de l’enregistrement de l’avis",
    deleted: "Avis supprimé",
    deleteFailed: "Erreur lors de la suppression de l’avis",
  },
  stars: {
    star: plural({ one: "{count} étoile", other: "{count} étoiles" }),
    moods: {
      1: "Bof",
      2: "Moyen",
      3: "Pas mal",
      4: "Très bon",
      5: "Excellent",
    },
  },
  report: {
    title: "Signaler le commentaire",
    intro:
      "Le commentaire est masqué immédiatement, jusqu’à ce que nous l’ayons vérifié.",
    question: "Pourquoi le signales-tu ?",
    reasons: {
      illegal: "Contenu illégal (p. ex. punissable par la loi)",
      hate: "Insulte, haine ou incitation à la haine",
      personal: "Données personnelles ou informations sur une personne",
      spam: "Spam ou publicité",
      other: "Autre chose",
    },
    note: "Motif",
    optional: "(facultatif)",
    notePlaceholder: "Qu’est-ce qui ne va pas dans ce commentaire ?",
    cancel: "Annuler",
    submit: "Signaler",
    thanks:
      "Merci pour ton signalement. Le commentaire est masqué jusqu’à ce que nous l’ayons vérifié.",
    failed: "Ça n’a pas marché. Réessaie, s’il te plaît.",
  },
  mealActions: {
    favorite: "Enregistrer",
    favorited: "Enregistré",
    favoriteAdded: "Ajouté aux favoris",
    favoriteRemoved: "Retiré des favoris",
    share: "Partager",
    linkCopied: "Lien copié",
    copyFailed: "Impossible de copier",
  },
} satisfies Messages["rating"];
