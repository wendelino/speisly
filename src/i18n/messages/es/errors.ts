import type { Messages } from "@/i18n/types";

export default {
  generic: "Algo ha salido mal. Inténtalo de nuevo.",
  failed: "No ha funcionado",
  failedLater: "No ha funcionado. Inténtalo de nuevo más tarde.",
  rateLimit: "Has ido un poco rápido. Inténtalo de nuevo en unos minutos.",
  rating: {
    noConsent: "Solo puedes valorar si aceptas las cookies",
    saveFailed: "Error al guardar la valoración",
    deleteFailed: "Error al eliminar la valoración",
    notFound: "No se ha encontrado ninguna valoración",
    created: "Valoración creada",
    updated: "Valoración actualizada",
    deleted: "Valoración eliminada",
  },
  comment: {
    likeNoConsent: "Solo puedes dar «Me gusta» si aceptas las cookies",
    likeOwn: "No puedes dar «Me gusta» a tu propio comentario",
    notFound: "Comentario no encontrado",
  },
} satisfies Messages["errors"];
