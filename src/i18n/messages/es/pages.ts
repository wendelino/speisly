import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "Favoritos",
    description: "Tus platos favoritos y cuándo vuelve a haberlos.",
    heading: "Tus favoritos",
    intro:
      "Guarda platos con el corazón en su página. Aquí verás cuándo vuelve a haberlos.",
    pushTitle: "Notificaciones",
    pushText:
      "Te avisamos la víspera cuando uno de tus favoritos está en el menú.",
    loading: "Cargando favoritos…",
    remove: "Quitar de favoritos",
    script: {
      empty: "Aún no tienes favoritos. Toca «Guardar» en un plato.",
      loadFailed: "No se han podido cargar los favoritos. ¿Tienes conexión?",
      next: "{day} · {mensen}",
      notPlanned: "Ahora no está en el menú",
      notPlannedLast: "Ahora no está en el menú · última vez: {day}",
      enable: "Activar",
      disable: "Desactivar",
      pushUnsupported:
        "Tu navegador no admite notificaciones. En el iPhone funcionan si añades Speisly a la pantalla de inicio.",
      pushBlocked:
        "Las notificaciones están bloqueadas en el navegador. Permítelas en la configuración del sitio web.",
      pushActive:
        "Activadas: la víspera recibirás un mensaje cuando uno de tus favoritos esté en el menú.",
    },
  },
  myData: {
    title: "Mis datos",
    description:
      "Tus valoraciones, comentarios, «Me gusta» y favoritos en Speisly: consúltalos, expórtalos o elimínalos.",
    heading: "Mis datos",
    intro:
      "Todo lo que Speisly ha guardado sobre este navegador. No hay cuentas: solo te reconocemos por una cookie.",
    favoritesTitle: "Favoritos y notificaciones",
    favoritesHint: "Tus platos guardados",
    priceTitle: "Mis precios",
    priceText:
      "¿Qué precios pagas? El menú y el orden los usarán. Se guarda solo en este navegador.",
    ratings: "Valoraciones",
    loading: "Cargando tus datos…",
    likes: "«Me gusta»",
    exportTitle: "Exportar datos",
    exportText:
      "Descarga todo lo que se muestra arriba como archivo JSON, incluidos tus favoritos.",
    exportButton: "Descargar como JSON",
    deleteTitle: "Eliminar todos mis datos",
    deleteText:
      "Elimina tus valoraciones y comentarios, tus «Me gusta», tus favoritos y las notificaciones de este dispositivo. No se puede deshacer.",
    deleteAll: "Eliminar todo",
    deleteConfirm: "Sí, eliminar definitivamente",
    cancel: "Cancelar",
    browserNote:
      "Tus datos están ligados a este navegador. En otro navegador, en una ventana privada o después de borrar las cookies, empiezas sin ellos.",
    edit: "Editar",
    remove: "Eliminar",
    script: {
      status: {
        pending: "En revisión",
        approved: "Publicado",
        rejected: "No publicado",
      },
      statusLikes: plural({
        one: "{status} · {count} «Me gusta»",
        other: "{status} · {count} «Me gusta»",
      }),
      noFavorites: "Aún no has guardado ningún plato",
      favoritesCount: plural({
        one: "{count} plato guardado",
        other: "{count} platos guardados",
      }),
      editLabel: "{meal}: editar valoración",
      removeLabel: "{meal}: eliminar valoración",
      confirmRemove: "¿Seguro?",
      retry: "Error. ¿Reintentar?",
      noRatings: "Todavía no has valorado nada.",
      loadFailed: "No se han podido cargar tus datos. ¿Tienes conexión?",
      since: "Datos guardados desde el {date}.",
      deleted: "Todo eliminado.",
      exportNote:
        "Datos que Speisly ha guardado con el identificador seudónimo de este navegador.",
    },
  },
  contact: {
    title: "Contacto",
    description: "¿Preguntas, ideas o has encontrado un error? Escríbenos.",
    heading: "Escríbenos",
    intro:
      "¿Preguntas, ideas o has encontrado un error? Te responderemos lo antes posible.",
  },
  feedback: {
    title: "Tu opinión",
    description: "Cuéntanos qué te gusta de Speisly y qué podemos mejorar.",
    heading: "¿Qué te parece Speisly?",
    intro:
      "Cuéntanos qué te gusta o qué podemos mejorar. No hace falta que des tu nombre ni tu correo.",
  },
  form: {
    email: "Tu correo electrónico",
    emailPlaceholder: "tu.correo@ejemplo.es",
    contactMessage: "Tu mensaje",
    feedbackMessage: "¿Qué opinas?",
    contactPlaceholder:
      "Cuéntanos lo que quieras. ¡Te escuchamos con mucho gusto!",
    feedbackPlaceholder: "¡Me encanta lo rápido que carga! Pero...",
    consent: "He leído la {link} y acepto el tratamiento de mis datos.",
    privacyLink: "política de privacidad",
    submitContact: "Enviar",
    submitFeedback: "Enviar opinión",
    sending: "Enviando...",
    successContact:
      "¡Gracias! Hemos recibido tu mensaje y te responderemos pronto.",
    successFeedback: "¡Gracias por tu opinión!",
    script: {
      emailMissing: "Falta tu correo electrónico.",
      emailInvalid: "Esto no parece un correo electrónico válido.",
      messageTooShort: "Escribe al menos {min} caracteres.",
      consentMissing: "Acepta la política de privacidad.",
    },
  },
  offline: {
    title: "Sin conexión",
    heading: "Ahora mismo no hay conexión",
    description:
      "Esta página aún no estaba guardada. En cuanto vuelvas a tener conexión, seguimos.",
    toPlan: "Ir al menú",
    available: "Disponible sin conexión:",
    banner: "Sin conexión: ves la última versión cargada",
    script: {
      home: "Inicio (última versión cargada)",
    },
  },
} satisfies Messages["pages"];
