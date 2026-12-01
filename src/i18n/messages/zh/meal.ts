import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  price: "€{price}",
  noPrice: "–",
  description: {
    prices: "价格：学生 {student}，职工 {staff}，访客 {guest}。",
    rating: plural({ other: "评分：{avg}/5 星（{count} 条评价）。" }),
  },
  extras: "配菜",
  original: "原文：{name}",
  tabs: {
    label: "菜品详情",
    ratings: "评价",
    ingredients: "成分",
    ingredientsShort: "成分",
    history: "供应记录",
    historyShort: "记录",
    count: plural({ other: "{count} 项" }),
  },
  prices: {
    student: "学生",
    staff: "职工",
    guest: "访客",
    none: "未标价格",
  },
  ingredients: {
    empty: "暂无成分信息。",
    disclaimer:
      "信息仅供参考，不作保证。请以食堂现场公示为准——如有过敏或不耐受，请向现场工作人员确认。",
    moreInfo: "了解更多添加剂和过敏原信息",
  },
  history: {
    empty: "暂无供应数据",
    servings: plural({ other: "供应次数" }),
    mensas: plural({ other: "食堂" }),
    last: "最近供应",
    firstServed: "首次供应：{date}",
    times: "{count} 次",
    range: "{from} – {to}",
  },
  og: {
    rating: plural({ other: "· {count} 条评价 · {price}" }),
    noRatings: "暂无评价 · {price}",
  },
} satisfies Messages["meal"];
