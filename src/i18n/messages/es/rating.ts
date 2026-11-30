import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  criteria: {
    price: "Calidad-precio",
    quantity: "Cantidad",
    taste: "Sabor",
  },
  summary: {
    empty: "Aún no hay valoraciones",
    emptyHint: "¿Ya lo has probado? ¡Cuéntanos qué tal estaba!",
    fromCount: plural({
      one: "de {count} valoración",
      other: "de {count} valoraciones",
    }),
    count: plural({
      one: "{count} valoración",
      other: "{count} valoraciones",
    }),
    mensaCount: plural({
      one: ", {count} valoración",
      other: ", {count} valoraciones",
    }),
    showMore: "Ver más",
    showLess: "Ver menos",
    byMensa: "Por comedor",
    recent: "Últimas fechas",
    comments: "Comentarios",
    report: "Denunciar",
  },
  likes: {
    label: "Me gusta",
    labelCount: "Me gusta ({count})",
    own: plural({
      one: "Tu comentario, {count} «Me gusta»",
      other: "Tu comentario, {count} «Me gusta»",
    }),
    failed: "No ha funcionado",
  },
  button: {
    rate: "Valorar ahora",
    change: "Cambiar valoración",
    loading: "Cargando...",
  },
  dialog: {
    title: "Valorar plato",
    description: "¿Qué tal estaba? Tus estrellas ayudan a todos a elegir.",
    overall: "Valoración general *",
    comment: "Comentario (opcional)",
    commentPlaceholder: "Estaba buenísimo, pero...",
    commentHint:
      "Los comentarios aparecen sin nombre. Los revisamos y eliminamos lo que sea ofensivo o inapropiado.",
    existing: "Tu valoración del {date}",
    delete: "Eliminar valoración",
    confirmDelete: "¿Seguro que quieres eliminar tu valoración?",
    cancel: "Cancelar",
    save: "Guardar valoración",
    saving: "Guardando...",
    saved: "Valoración guardada",
    saveFailed: "Error al guardar la valoración",
    deleted: "Valoración eliminada",
    deleteFailed: "Error al eliminar la valoración",
  },
  stars: {
    star: plural({ one: "{count} estrella", other: "{count} estrellas" }),
    moods: {
      1: "Flojo",
      2: "Pasable",
      3: "Bastante bien",
      4: "Rico",
      5: "Excelente",
    },
  },
  report: {
    title: "Denunciar comentario",
    intro: "El comentario se oculta de inmediato hasta que lo revisemos.",
    question: "¿Por qué lo denuncias?",
    reasons: {
      illegal: "Contenido ilegal (p. ej., constitutivo de delito)",
      hate: "Insultos, odio o incitación al odio",
      personal: "Datos personales o información sobre una persona",
      spam: "Spam o publicidad",
      other: "Otro motivo",
    },
    note: "Motivo",
    optional: "(opcional)",
    notePlaceholder: "¿Qué problema tiene el comentario?",
    cancel: "Cancelar",
    submit: "Denunciar",
    thanks:
      "Gracias por avisarnos. El comentario permanecerá oculto hasta que lo revisemos.",
    failed: "No ha funcionado. Inténtalo de nuevo.",
  },
  mealActions: {
    favorite: "Guardar",
    favorited: "Guardado",
    favoriteAdded: "Añadido a favoritos",
    favoriteRemoved: "Quitado de favoritos",
    share: "Compartir",
    linkCopied: "Enlace copiado",
    copyFailed: "No se ha podido copiar",
  },
} satisfies Messages["rating"];
