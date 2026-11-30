import { plural } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export default {
  favorites: {
    title: "Favourites",
    description: "Your favourite dishes and when they're next on the menu.",
    heading: "Your favourites",
    intro:
      "Save dishes on their page with the heart. Here you can see when they're back on the menu.",
    pushTitle: "Notifications",
    pushText:
      "We'll let you know the evening before when a favourite is on the menu.",
    loading: "Loading favourites…",
    remove: "Remove from favourites",
    script: {
      empty: "No favourites yet. Tap “Save” on a dish.",
      loadFailed: "Couldn't load favourites. Are you online?",
      next: "{day} · {mensen}",
      notPlanned: "Not on the menu right now",
      notPlannedLast: "Not on the menu right now · last on {day}",
      enable: "Turn on",
      disable: "Turn off",
      pushUnsupported:
        "Your browser doesn't support notifications. On iPhone, they work once you add Speisly to your Home Screen.",
      pushBlocked:
        "Notifications are blocked in your browser. Allow them in the site settings.",
      pushActive:
        "On: you'll get a message the evening before when a favourite is on the menu.",
    },
  },
  myData: {
    title: "My data",
    description:
      "Your ratings, comments, likes and favourites on Speisly – view, export or delete them.",
    heading: "My data",
    intro:
      "Everything Speisly has stored for this browser. There are no accounts: we only recognise you by a cookie.",
    favoritesTitle: "Favourites & notifications",
    favoritesHint: "Your saved dishes",
    priceTitle: "My prices",
    priceText:
      "Which prices do you pay? The menu and sorting will then use them. Saved in this browser only.",
    ratings: "Ratings",
    loading: "Loading your data…",
    likes: "Likes",
    exportTitle: "Export data",
    exportText:
      "Downloads everything shown above as a JSON file, including your favourites.",
    exportButton: "Download as JSON",
    deleteTitle: "Delete all my data",
    deleteText:
      "Deletes your ratings and comments, your likes, your favourites and the notifications on this device. This can't be undone.",
    deleteAll: "Delete everything",
    deleteConfirm: "Yes, delete for good",
    cancel: "Cancel",
    browserNote:
      "Your data is tied to this browser. In another browser, a private window or after clearing your cookies, you start without it.",
    edit: "Edit",
    remove: "Delete",
    script: {
      status: {
        pending: "Under review",
        approved: "Published",
        rejected: "Not published",
      },
      statusLikes: plural({
        one: "{status} · {count} like",
        other: "{status} · {count} likes",
      }),
      noFavorites: "No dishes saved yet",
      favoritesCount: plural({
        one: "{count} dish saved",
        other: "{count} dishes saved",
      }),
      editLabel: "{meal}: edit rating",
      removeLabel: "{meal}: delete rating",
      confirmRemove: "Really delete?",
      retry: "Error – try again?",
      noRatings: "You haven't rated anything yet.",
      loadFailed: "Couldn't load your data. Are you online?",
      since: "Stored since {date}.",
      deleted: "Everything deleted.",
      exportNote:
        "Data Speisly has stored under this browser's pseudonymous identifier.",
    },
  },
  contact: {
    title: "Contact",
    description: "Questions, ideas or found a bug? Write to us.",
    heading: "Write to us",
    intro:
      "Questions, ideas or found a bug? We'll get back to you as soon as possible.",
  },
  feedback: {
    title: "Feedback",
    description:
      "Tell us what you like about Speisly and what we could do better.",
    heading: "How do you like Speisly?",
    intro:
      "Tell us what you like or what we could do better. You don't need to give your name or email address.",
  },
  form: {
    email: "Your email address",
    emailPlaceholder: "your.email@example.com",
    contactMessage: "Your message",
    feedbackMessage: "What do you think?",
    contactPlaceholder:
      "Just tell us what's on your mind. We're happy to listen!",
    feedbackPlaceholder: "I love how fast it loads! But ...",
    consent: "I have read the {link} and agree to the processing of my data.",
    privacyLink: "privacy policy",
    submitContact: "Send",
    submitFeedback: "Send feedback",
    sending: "Sending...",
    successContact:
      "Thank you! We've received your message and will get back to you soon.",
    successFeedback: "Thanks for your feedback!",
    script: {
      emailMissing: "Your email address is missing.",
      emailInvalid: "That doesn't look like a valid email address.",
      messageTooShort: "Please write at least {min} characters.",
      consentMissing: "Please agree to the privacy policy.",
    },
  },
  offline: {
    title: "Offline",
    heading: "No connection right now",
    description:
      "This page hasn't been saved yet. As soon as you're back online, you can carry on.",
    toPlan: "Go to menu",
    available: "Available offline:",
    banner: "Offline – you're seeing the last loaded version",
    script: {
      home: "Home page (last loaded)",
    },
  },
} satisfies Messages["pages"];
