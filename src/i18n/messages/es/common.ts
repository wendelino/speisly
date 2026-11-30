import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Menús actuales de los comedores de la Martin-Luther-Universität Halle-Wittenberg",
    keywords: "menú,comedor universitario,Mensa,MLU,Halle,comida,Speisly",
    logoAlt: "Logotipo de Speisly",
    manifestDescription:
      "Speisly - menú de los comedores de la Martin-Luther-Universität Halle-Wittenberg",
  },
  header: {
    home: "Speisly – ir a la página de inicio",
    nav: "Más páginas",
    feedback: "Tu opinión",
    myData: "Mis datos",
  },
  language: {
    label: "Idioma",
    choose: "Elegir idioma",
    suggestion: "Speisly también está disponible en español.",
    switch: "Cambiar",
    dismiss: "Cerrar",
    legalOnlyEnglish: "Este texto solo está disponible en alemán e inglés.",
  },
  footer: {
    nav: "Pie de página",
    plan: "Menú",
    contact: "Contacto",
    feedback: "Tu opinión",
    privacy: "Privacidad",
    imprint: "Aviso legal",
    tagline:
      "Los menús de los comedores de Halle: rápidos, claros y con vuestras valoraciones.",
    missingTitle: "¿Echas algo en falta?",
    missingText:
      "Speisly todavía está en desarrollo y mejora sin parar. ¡Nos encanta recibir ideas!",
    giveFeedback: "Danos tu opinión",
    disclaimer:
      "Toda la información se ofrece sin garantía, en especial la de platos, precios, ingredientes y alérgenos. Los datos proceden del Studentenwerk Halle; lo que vale son los carteles del comedor.",
    madeWithBefore: "Hecho con",
    love: "amor",
    madeWithAfter: "para los estudiantes de Halle",
  },
  back: "Volver",
  notFound: {
    title: "Página no encontrada",
    heading: "Aquí el plato está vacío",
    description:
      "Esta página no existe (o ya no existe). ¿Quizá encuentras tu plato en el menú?",
    toPlan: "Ir al menú",
  },
} satisfies Messages["common"];
