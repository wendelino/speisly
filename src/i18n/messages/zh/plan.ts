import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  title: "{day}菜单",
  titleToday: "今日菜单，{day}",
  heading: "{day}的菜单",
  daySelector: {
    label: "选择日期",
    today: "今天",
    more: "更多",
    calendar: "在日历中选择其他日期",
    calendarSelected: "日历，已选：{day}",
  },
  mensaNav: "跳转到食堂",
  favorite: "收藏",
  mealCount: plural({ other: "{count} 道菜" }),
  moreMeals: "更多菜品",
  moreMealsHint: "自助餐和小份菜",
  cardRating: plural({ other: "{rating}/5 星（{count} 条评价）" }),
  hiddenNote: {
    hidden: plural({ other: "已隐藏 {count} 道菜" }),
    shown: plural({ other: "正在显示 {count} 道已隐藏的菜" }),
    show: "显示",
    hideAgain: "重新隐藏",
  },
  noMeals: {
    dayTitle: "厨房没开火",
    dayText: "{day}没有供应菜品。换一天看看吧。",
    dayTextUnknown: "这一天没有供应菜品。换一天看看吧。",
    filterTitle: "什么也没找到",
    filterText: "没有符合筛选条件的菜品。换个选择试试吧！",
    resetFilter: "重置筛选",
  },
} satisfies Messages["plan"];
