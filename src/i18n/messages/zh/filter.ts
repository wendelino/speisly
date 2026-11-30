import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  fab: {
    button: "筛选",
    removeMensen: "移除食堂筛选",
    removeExcluded: "移除成分筛选",
    removeDiet: "移除“{diet}”筛选",
    onlyDiet: "仅{diet}",
    mensaChip: plural({ other: "{count} 个食堂" }),
    excludedChip: plural({ other: "排除 {count} 种成分" }),
  },
  dialog: {
    title: "筛选",
    description: "选择饮食类型、排序方式、要排除的成分和常去的食堂。",
    diet: "饮食",
    dietAll: "全部",
    sort: "排序",
    sorts: {
      default: "默认",
      priceAsc: "价格从低到高",
      priceDesc: "价格从高到低",
      rating: "评分最高",
    },
    excluded: {
      title: "排除成分",
      none: "过敏原、猪肉、酒精……",
      without: "不含{list}",
      separator: "、",
      description: "含有所选成分的菜品将从菜单中隐藏。",
      allergens: "过敏原",
      more: "其他成分",
      disclaimer:
        "筛选依据 Studentenwerk 的标注，不作保证：此筛选并不能确保安全，也不是清真或犹太洁食认证。如有疑问，请向食堂工作人员确认。",
      reset: "重置",
      done: "完成",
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
