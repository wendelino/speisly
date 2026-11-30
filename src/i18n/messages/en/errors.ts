import type { Messages } from "@/i18n/types";

export default {
  generic: "Something went wrong. Please try again.",
  failed: "That didn't work",
  failedLater: "That didn't work. Please try again later.",
  rateLimit: "That was a bit quick. Please try again in a few minutes.",
  rating: {
    noConsent: "Ratings are only possible with cookie consent",
    saveFailed: "Couldn't save the rating",
    deleteFailed: "Couldn't delete the rating",
    notFound: "No rating found",
    created: "Rating created",
    updated: "Rating updated",
    deleted: "Rating deleted",
  },
  comment: {
    likeNoConsent: "Liking is only possible with cookie consent",
    likeOwn: "You can't like your own comment",
    notFound: "Comment not found",
  },
} satisfies Messages["errors"];
