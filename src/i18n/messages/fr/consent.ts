import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "Un petit cookie ?",
    text: "Nous utilisons des cookies pour enregistrer tes avis et t’offrir une meilleure expérience. Pour en savoir plus, consulte notre {link}.",
    privacyLink: "politique de confidentialité",
    reject: "Refuser",
    accept: "Accepter",
    saved: "Préférences de cookies enregistrées",
    updated: "Préférences de cookies mises à jour",
  },
  required: {
    title: "Consentement requis",
    text: "Pour noter des plats, nous avons besoin de ton accord pour les cookies.",
    open: "Ouvrir les préférences de cookies",
  },
  change: "Modifier les préférences de cookies",
} satisfies Messages["consent"];
