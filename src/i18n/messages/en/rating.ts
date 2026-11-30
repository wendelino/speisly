import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  criteria: {
    price: "Value for money",
    quantity: "Portion size",
    taste: "Taste",
  },
  summary: {
    empty: "No ratings yet",
    emptyHint: "Already tried it? Tell us how it tasted!",
    fromCount: plural({
      one: "from {count} rating",
      other: "from {count} ratings",
    }),
    count: plural({ one: "{count} rating", other: "{count} ratings" }),
    mensaCount: plural({
      one: ", {count} rating",
      other: ", {count} ratings",
    }),
    showMore: "Show more",
    showLess: "Show less",
    byMensa: "By canteen",
    recent: "Recent servings",
    comments: "Comments",
    report: "Report",
  },
  likes: {
    label: "Like",
    labelCount: "Like ({count})",
    own: plural({
      one: "Your comment, {count} like",
      other: "Your comment, {count} likes",
    }),
    failed: "That didn't work",
  },
  button: {
    rate: "Rate now",
    change: "Change rating",
    loading: "Loading...",
  },
  dialog: {
    title: "Rate dish",
    description: "How did you like it? Your stars help everyone choose.",
    overall: "Overall rating *",
    comment: "Comment (optional)",
    commentPlaceholder: "It was really tasty, but...",
    commentHint:
      "Comments appear without names. We read them and remove anything offensive or inappropriate.",
    existing: "Your rating from {date}",
    delete: "Delete rating",
    confirmDelete: "Do you really want to delete your rating?",
    cancel: "Cancel",
    save: "Save rating",
    saving: "Saving...",
    saved: "Rating saved",
    saveFailed: "Couldn't save the rating",
    deleted: "Rating deleted",
    deleteFailed: "Couldn't delete the rating",
  },
  stars: {
    star: plural({ one: "{count} star", other: "{count} stars" }),
    moods: {
      1: "Meh",
      2: "So-so",
      3: "Pretty good",
      4: "Tasty",
      5: "Excellent",
    },
  },
  report: {
    title: "Report comment",
    intro: "The comment will be hidden immediately until we have reviewed it.",
    question: "Why are you reporting it?",
    reasons: {
      illegal: "Illegal content (e.g. criminal)",
      hate: "Insults, hate or incitement",
      personal: "Personal data or information about a person",
      spam: "Spam or advertising",
      other: "Something else",
    },
    note: "Reason",
    optional: "(optional)",
    notePlaceholder: "What's wrong with this comment?",
    cancel: "Cancel",
    submit: "Report",
    thanks:
      "Thanks for your report. The comment is hidden until we have reviewed it.",
    failed: "That didn't work. Please try again.",
  },
  mealActions: {
    favorite: "Save",
    favorited: "Saved",
    favoriteAdded: "Added to favourites",
    favoriteRemoved: "Removed from favourites",
    share: "Share",
    linkCopied: "Link copied",
    copyFailed: "Couldn't copy",
  },
} satisfies Messages["rating"];
