import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Current menus of the canteens at Martin Luther University Halle-Wittenberg",
    keywords: "menu,canteen,Mensa,MLU,Halle,university,food,Speisly",
    logoAlt: "Speisly logo",
    manifestDescription:
      "Speisly - canteen menus of Martin Luther University Halle-Wittenberg",
  },
  header: {
    home: "Speisly – go to home page",
    nav: "More pages",
    feedback: "Feedback",
    myData: "My data",
  },
  language: {
    label: "Language",
    choose: "Choose language",
    // Shown to English-speaking visitors on another language's page
    suggestion: "Speisly is also available in English.",
    switch: "Switch",
    dismiss: "Close",
    legalOnlyEnglish: "This text is only available in German and English.",
  },
  footer: {
    nav: "Footer",
    plan: "Menu",
    contact: "Contact",
    feedback: "Feedback",
    privacy: "Privacy",
    imprint: "Imprint",
    tagline:
      "The menus of the canteens in Halle – quick, clear and with your ratings.",
    missingTitle: "Missing something?",
    missingText:
      "Speisly is still in development and getting better all the time. We'd love to hear your ideas!",
    giveFeedback: "Give feedback",
    disclaimer:
      "All information without guarantee, especially regarding dishes, prices, ingredients and allergens. The data comes from Studentenwerk Halle; the notices displayed in the canteen are binding.",
    // "Made with ♥ for students in Halle": heart between before and after
    madeWithBefore: "Made with",
    love: "love",
    madeWithAfter: "for students in Halle",
  },
  back: "Back",
  notFound: {
    title: "Page not found",
    heading: "This plate is empty",
    description:
      "Sorry, this page doesn't exist (any more). Maybe you'll find your dish on the menu?",
    toPlan: "Go to menu",
  },
} satisfies Messages["common"];
