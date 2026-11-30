import type { Messages } from "@/i18n/types";

export default {
  title: "Speisly як застосунок",
  descriptionIos:
    "Додай Speisly на початковий екран – і меню відкриватиметься одним дотиком, на весь екран, як справжній застосунок.",
  descriptionAndroid:
    "Додай Speisly на головний екран – і меню відкриватиметься одним дотиком, на весь екран, як справжній застосунок.",
  native:
    "Один дотик – і Speisly з’явиться як застосунок на твоєму головному екрані.",
  later: "Пізніше",
  install: "Встановити",
  gotIt: "Зрозуміло",
  openElsewhere:
    "У цьому браузері це, на жаль, не працює. Відкрий {host} у {browser} – там покажемо, як це зробити.",
  copyLink: "Скопіювати посилання",
  linkCopied: "Посилання скопійовано!",
  keys: {
    share: "Поширити",
    addHome: "На початковий екран",
    add: "Додати",
    installApp: "Встановити застосунок",
    addStart: "Додати на головний екран",
    install: "Встановити",
    addPageTo: "Додати сторінку до",
    startScreen: "Головний екран",
  },
  steps: {
    safariShareTablet: "Торкнися {share} угорі праворуч біля адресного рядка.",
    safariSharePhone: "Торкнися {share} унизу (з iOS 26 спершу {more}).",
    safariAddHome: "Прокрути трохи вниз і вибери {addHome}.",
    tapAddTopRight: "Торкнися {add} угорі праворуч – готово!",
    chromeShare: "Торкнися {share} угорі праворуч в адресному рядку.",
    edgeShare: "Торкнися {more} унизу, а потім {share}.",
    firefoxShare: "Торкнися {menu} унизу праворуч, а потім {share}.",
    chooseAddHome: "Вибери {addHome}.",
    tapAdd: "Торкнися {add} – готово!",
    tapMenu: "Торкнися {menu}.",
    tapMenuTopRight: "Торкнися {menu} угорі праворуч.",
    tapMenuBottom: "Торкнися {menu} унизу.",
    tapMenuBottomRight: "Торкнися {menu} унизу праворуч.",
    chooseInstallApp: "Вибери {installApp} або {addStart}.",
    confirmInstall: "Підтверди кнопкою {install} – готово!",
    samsungChoose: "Вибери {addPageTo}, а потім {startScreen}.",
    firefoxChoose: "Вибери {install} або {addStart}.",
    confirmAdd: "Підтверди кнопкою {add} – готово!",
    openMenu: "Відкрий меню свого браузера.",
    chooseAddStart: "Вибери {addStart} або {installApp}.",
    confirm: "Підтверди – готово!",
  },
} satisfies Messages["install"];
