import type { Messages } from "@/i18n/types";

export default {
  title: "Speisly as an app",
  descriptionIos:
    "Add Speisly to your Home Screen – the menu is then just a tap away, full screen like a real app.",
  descriptionAndroid:
    "Add Speisly to your home screen – the menu is then just a tap away, full screen like a real app.",
  native:
    "One tap is all it takes – Speisly lands on your home screen as an app.",
  later: "Later",
  install: "Install",
  gotIt: "Got it",
  openElsewhere:
    "Sorry, this doesn't work in this browser. Open {host} in {browser} – we'll show you how there.",
  copyLink: "Copy link",
  linkCopied: "Link copied!",
  // Labels of buttons and menu items as shown by the browser
  keys: {
    share: "Share",
    addHome: "Add to Home Screen",
    add: "Add",
    installApp: "Install app",
    addStart: "Add to home screen",
    install: "Install",
    addPageTo: "Add page to",
    startScreen: "Home screen",
  },
  steps: {
    safariShareTablet: "Tap {share} at the top right, next to the address bar.",
    safariSharePhone:
      "Tap {share} at the bottom (from iOS 26, tap {more} first).",
    safariAddHome: "Scroll down a little and choose {addHome}.",
    tapAddTopRight: "Tap {add} at the top right – done!",
    chromeShare: "Tap {share} at the top right in the address bar.",
    edgeShare: "Tap {more} at the bottom, then {share}.",
    firefoxShare: "Tap {menu} at the bottom right, then {share}.",
    chooseAddHome: "Choose {addHome}.",
    tapAdd: "Tap {add} – done!",
    tapMenu: "Tap {menu}.",
    tapMenuTopRight: "Tap {menu} at the top right.",
    tapMenuBottom: "Tap {menu} at the bottom.",
    tapMenuBottomRight: "Tap {menu} at the bottom right.",
    chooseInstallApp: "Choose {installApp} or {addStart}.",
    confirmInstall: "Confirm with {install} – done!",
    samsungChoose: "Choose {addPageTo}, then {startScreen}.",
    firefoxChoose: "Choose {install} or {addStart}.",
    confirmAdd: "Confirm with {add} – done!",
    openMenu: "Open your browser's menu.",
    chooseAddStart: "Choose {addStart} or {installApp}.",
    confirm: "Confirm – done!",
  },
} satisfies Messages["install"];
