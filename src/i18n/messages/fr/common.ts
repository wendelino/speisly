import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Menus actuels des cantines de la Martin-Luther-Universität Halle-Wittenberg",
    keywords:
      "menu,cantine,Mensa,restaurant universitaire,MLU,Halle,repas,Speisly",
    logoAlt: "Logo Speisly",
    manifestDescription:
      "Speisly – menus des cantines de la Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – accueil",
    nav: "Autres pages",
    feedback: "Feedback",
    myData: "Mes données",
  },
  language: {
    label: "Langue",
    choose: "Choisir la langue",
    suggestion: "Speisly existe aussi en français.",
    switch: "Changer",
    dismiss: "Fermer",
    legalOnlyEnglish: "Ce texte n’est disponible qu’en allemand et en anglais.",
  },
  footer: {
    nav: "Pied de page",
    plan: "Menu",
    contact: "Contact",
    feedback: "Feedback",
    privacy: "Confidentialité",
    imprint: "Mentions légales",
    tagline:
      "Les menus des cantines de Halle – rapides, clairs et avec vos avis.",
    missingTitle: "Il te manque quelque chose ?",
    missingText:
      "Speisly est encore en développement et s’améliore sans cesse. Toutes tes idées sont les bienvenues !",
    giveFeedback: "Donner ton avis",
    disclaimer:
      "Toutes les informations sont fournies sans garantie, notamment sur les plats, les prix, les ingrédients et les allergènes. Les données proviennent du Studentenwerk Halle ; seuls les affichages à la cantine font foi.",
    madeWithBefore: "Fait avec",
    love: "amour",
    madeWithAfter: "pour les étudiants de Halle",
  },
  back: "Retour",
  notFound: {
    title: "Page introuvable",
    heading: "L’assiette est vide",
    description:
      "Cette page n’existe pas (ou plus). Tu trouveras peut-être ton plat dans le menu ?",
    toPlan: "Voir le menu",
  },
} satisfies Messages["common"];
