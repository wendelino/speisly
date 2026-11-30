import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "来点 Cookie 吗？",
    text: "我们使用 Cookie 来保存你的评价，并为你提供更好的体验。更多信息请查看我们的{link}。",
    privacyLink: "隐私政策",
    reject: "拒绝",
    accept: "接受",
    saved: "Cookie 设置已保存",
    updated: "Cookie 设置已更新",
  },
  required: {
    title: "需要你的同意",
    text: "要评价菜品，需要你同意使用 Cookie。",
    open: "打开 Cookie 设置",
  },
  change: "更改 Cookie 设置",
} satisfies Messages["consent"];
