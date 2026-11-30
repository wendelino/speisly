import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "¿Te apetecen unas cookies?",
    text: "Usamos cookies para guardar tus valoraciones y ofrecerte una mejor experiencia. Encontrarás más información en nuestra {link}.",
    privacyLink: "política de privacidad",
    reject: "Rechazar",
    accept: "Aceptar",
    saved: "Preferencias de cookies guardadas",
    updated: "Preferencias de cookies actualizadas",
  },
  required: {
    title: "Consentimiento necesario",
    text: "Para valorar platos necesitamos tu consentimiento para las cookies.",
    open: "Abrir preferencias de cookies",
  },
  change: "Cambiar preferencias de cookies",
} satisfies Messages["consent"];
