import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "筛选",
    removeMensen: "移除食堂筛选",
    removeAllergens: "移除过敏原筛选",
    removeDiet: "移除“{diet}”筛选",
    onlyDiet: "仅{diet}",
    mensaChip: plural({ other: "{count} 个食堂" }),
    allergenChip: plural({ other: "排除 {count} 种过敏原" }),
  },
  dialog: {
    title: "筛选",
    description: "选择饮食类型、过敏原、排序方式和常去的食堂。",
    diet: "饮食",
    dietAll: "全部",
    sort: "排序",
    sorts: {
      default: "默认",
      priceAsc: "价格从低到高",
      priceDesc: "价格从高到低",
      rating: "评分最高",
    },
    allergens: {
      title: "排除过敏原",
      none: "未排除任何过敏原",
      without: "不含{list}",
      separator: "、",
      disclaimer:
        "含有所选过敏原的菜品将从菜单中隐藏。筛选依据 Studentenwerk 提供的信息，不作保证：此筛选并不能确保安全。如有疑问，请向食堂工作人员确认。",
      reset: "重置过敏原",
    },
    mensen: {
      title: "食堂",
      none: "不选择 = 全部食堂",
      selected: plural({ other: "已选 {count} 个" }),
      selectAll: "全选",
      deselectAll: "取消全选",
    },
  },
} satisfies Messages["filter"];
