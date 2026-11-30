import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    titleTomorrow: plural({ other: "明天有 {count} 道你收藏的菜" }),
    titleOnDay: plural({ other: "{weekday}有 {count} 道你收藏的菜" }),
    body: "“{name}”（{mensen}）",
    bodyAndOne: "“{name}”（{mensen}）和“{other}”",
    bodyAndMore: plural({
      other: "“{name}”（{mensen}）及另外 {count} 道收藏的菜",
    }),
  },
} satisfies Messages["push"];
