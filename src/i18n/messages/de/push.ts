/**
 * Push-Benachrichtigungen zu Favoriten (src/server/push.ts). Der Server
 * schreibt sie in der Sprache, in der das Abo angelegt wurde.
 */
import { plural } from "@/i18n/format";

export default {
  favorites: {
    /** Titel für morgen (der übliche Lauf am Vorabend) */
    titleTomorrow: plural({
      one: "Morgen gibt’s deinen Favoriten",
      other: "Morgen gibt’s {count} deiner Favoriten",
    }),
    /** Titel für einen anderen Tag (manueller Lauf), `{weekday}`: „Freitag“ */
    titleOnDay: plural({
      one: "Am {weekday} gibt’s deinen Favoriten",
      other: "Am {weekday} gibt’s {count} deiner Favoriten",
    }),
    /** `{mensen}`: Mensen, in denen es das Gericht gibt */
    body: "„{name}“ ({mensen})",
    bodyAndOne: "„{name}“ ({mensen}) und „{other}“",
    /** nur ab zwei weiteren Favoriten */
    bodyAndMore: plural({
      other: "„{name}“ ({mensen}) und {count} weitere Favoriten",
    }),
  },
};
