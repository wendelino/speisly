import type { Messages } from "@/i18n/types";

export default {
  status: {
    open: "营业中",
    soon: "{time} 打烊",
    before: "{time} 开门",
    after: "已打烊",
    closed: "今日休息",
    closedOnDay: "休息",
    range: "{from}–{to}",
    until: "营业至 {time}",
    moreInfo: "信息与营业时间",
  },
  drawer: {
    description: "地址与营业时间",
    address: "地址",
    hours: "营业时间",
    hotFood: "热菜供应",
    hotFoodFrom: "{time} 起",
    cafebar: "咖啡吧",
    cafebarLocation: {
      groundFloor: "一楼",
      merseburg: "三楼，Hg/A",
    },
    closed: "休息",
    today: "今天",
    note: "以上为学期内营业时间。Studentenwerk 会另行公布闭店安排（例如夏季）。",
    website: "Studentenwerk 页面",
    maps: "在 Google 地图中查看",
  },
} satisfies Messages["mensa"];
