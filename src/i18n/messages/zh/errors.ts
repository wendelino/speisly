import type { Messages } from "@/i18n/types";

export default {
  generic: "出了点问题，请再试一次。",
  failed: "操作失败",
  failedLater: "操作失败，请稍后再试。",
  rateLimit: "操作太快了，请过几分钟再试。",
  rating: {
    noConsent: "同意使用 Cookie 后才能评价",
    saveFailed: "保存评价失败",
    deleteFailed: "删除评价失败",
    notFound: "未找到评价",
    created: "评价已提交",
    updated: "评价已更新",
    deleted: "评价已删除",
  },
  comment: {
    likeNoConsent: "同意使用 Cookie 后才能点赞",
    likeOwn: "不能给自己的评论点赞",
    notFound: "未找到评论",
  },
} satisfies Messages["errors"];
