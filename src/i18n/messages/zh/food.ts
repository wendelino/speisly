import type { Messages } from "@/i18n/types";

export default {
  diet: {
    vegan: "纯素",
    veggie: "素食",
    meat: "肉类",
    fish: "鱼类",
    notVeggie: "含动物凝乳酶",
  },
  allergens: {
    A: { label: "麸质", hint: "小麦、黑麦、大麦、燕麦、斯佩尔特小麦" },
    B: { label: "甲壳类", hint: "" },
    C: { label: "蛋类", hint: "" },
    D: { label: "花生", hint: "" },
    E: { label: "大豆", hint: "" },
    F: { label: "乳类", hint: "包括乳糖" },
    G: { label: "坚果", hint: "杏仁、核桃、腰果……" },
    H: { label: "芹菜", hint: "" },
    I: { label: "芥末", hint: "" },
    J: { label: "芝麻", hint: "" },
    K: { label: "亚硫酸盐", hint: "" },
    L: { label: "羽扇豆", hint: "" },
    M: { label: "软体动物", hint: "" },
    N: { label: "鱼类", hint: "" },
  },
  exclusions: {
    "45": { label: "猪肉", hint: "" },
    "46": { label: "牛肉", hint: "" },
    "12": { label: "酒精", hint: "" },
    "65": { label: "明胶", hint: "通常来自猪" },
  },
} satisfies Messages["food"];
