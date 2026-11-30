import type { Messages } from "@/i18n/types";

export default {
  dialog: {
    title: "Fancy a cookie?",
    text: "We use cookies to save your ratings and give you a better experience. You can find out more in our {link}.",
    privacyLink: "privacy policy",
    reject: "Reject",
    accept: "Accept",
    saved: "Cookie settings saved",
    updated: "Cookie settings updated",
  },
  required: {
    title: "Consent required",
    text: "To rate dishes, we need your consent to cookies.",
    open: "Open cookie settings",
  },
  change: "Change cookie settings",
} satisfies Messages["consent"];
