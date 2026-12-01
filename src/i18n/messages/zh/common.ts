import type { Messages } from "@/i18n/types";

export default {
  meta: {
    description:
      "Martin-Luther-Universität Halle-Wittenberg（哈勒大学）各食堂的最新菜单",
    keywords: "菜单,食堂,Mensa,MLU,Halle,哈勒,Speisly",
    logoAlt: "Speisly 标志",
    manifestDescription:
      "Speisly - Martin-Luther-Universität Halle-Wittenberg 食堂菜单",
  },
  header: {
    home: "Speisly – 返回首页",
    nav: "更多页面",
    feedback: "反馈",
    myData: "我的数据",
    skipToContent: "跳到正文",
    skipToPlan: "跳到菜单",
  },
  language: {
    label: "语言",
    choose: "选择语言",
    suggestion: "Speisly 也提供简体中文版。",
    switch: "切换",
    dismiss: "关闭",
  },
  footer: {
    nav: "页脚",
    plan: "菜单",
    contact: "联系我们",
    feedback: "反馈",
    privacy: "隐私政策",
    imprint: "法律声明",
    tagline: "哈勒各食堂的菜单——快速、清晰，还有大家的评价。",
    missingTitle: "还缺点什么？",
    missingText: "Speisly 仍在开发中，并在不断改进。欢迎你提出任何想法！",
    giveFeedback: "提供反馈",
    disclaimer:
      "所有信息仅供参考，不作保证，尤其是菜品、价格、成分和过敏原信息。数据来自 Studentenwerk Halle，请以食堂现场公示为准。",
    madeWithBefore: "用",
    love: "爱",
    madeWithAfter: "为哈勒的同学们打造",
  },
  back: "返回",
  notFound: {
    title: "页面未找到",
    heading: "这里的盘子空空如也",
    description:
      "抱歉，这个页面不存在（或已被移除）。也许你能在菜单上找到想要的菜？",
    toPlan: "前往菜单",
  },
} satisfies Messages["common"];
