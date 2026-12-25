import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "Open",
    soon: "Closes at {time}",
    before: "Opens at {time}",
    after: "Closed",
    closed: "Closed today",
    closedOnDay: "Closed",
    range: "{from}–{to}",
    until: "until {time}",
    moreInfo: "Info and opening hours",
  },
  drawer: {
    description: "Address and opening hours",
    address: "Address",
    hours: "Opening hours",
    hotFood: "Hot meals",
    hotFoodFrom: "from {time}",
    cafebar: "Café bar",
    cafebarLocation: {
      groundFloor: "ground floor",
      merseburg: "2nd floor, Hg/A",
    },
    closed: "closed",
    today: "Today",
    note: "Hours apply during the semester. The Studentenwerk announces closures, e.g. in summer, separately.",
    website: "Page at the Studentenwerk",
    maps: "Show in Google Maps",
  },
} satisfies Messages["mensa"];
