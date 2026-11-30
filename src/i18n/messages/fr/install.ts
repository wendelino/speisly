import type { Messages } from "@/i18n/types";

export default {
  title: "Speisly en appli",
  descriptionIos:
    "Ajoute Speisly à ton écran d’accueil : le menu s’ouvre d’un seul geste, en plein écran comme une vraie appli.",
  descriptionAndroid:
    "Ajoute Speisly à ton écran d’accueil : le menu s’ouvre d’un seul geste, en plein écran comme une vraie appli.",
  native:
    "Un seul geste suffit : Speisly s’installe comme appli sur ton écran d’accueil.",
  later: "Plus tard",
  install: "Installer",
  gotIt: "Compris",
  openElsewhere:
    "Malheureusement, ça ne marche pas dans ce navigateur. Ouvre {host} dans {browser} : on t’y montre comment faire.",
  copyLink: "Copier le lien",
  linkCopied: "Lien copié !",
  keys: {
    share: "Partager",
    addHome: "Sur l’écran d’accueil",
    add: "Ajouter",
    installApp: "Installer l’application",
    addStart: "Ajouter à l’écran d’accueil",
    install: "Installer",
    addPageTo: "Ajouter la page à",
    startScreen: "Écran d’accueil",
  },
  steps: {
    safariShareTablet:
      "Appuie sur {share} en haut à droite, à côté de la barre d’adresse.",
    safariSharePhone:
      "Appuie sur {share} en bas (à partir d’iOS 26, d’abord sur {more}).",
    safariAddHome: "Fais défiler un peu vers le bas et choisis {addHome}.",
    tapAddTopRight: "Appuie sur {add} en haut à droite – c’est fait !",
    chromeShare: "Appuie sur {share} en haut à droite dans la barre d’adresse.",
    edgeShare: "Appuie sur {more} en bas, puis sur {share}.",
    firefoxShare: "Appuie sur {menu} en bas à droite, puis sur {share}.",
    chooseAddHome: "Choisis {addHome}.",
    tapAdd: "Appuie sur {add} – c’est fait !",
    tapMenu: "Appuie sur {menu}.",
    tapMenuTopRight: "Appuie sur {menu} en haut à droite.",
    tapMenuBottom: "Appuie sur {menu} en bas.",
    tapMenuBottomRight: "Appuie sur {menu} en bas à droite.",
    chooseInstallApp: "Choisis {installApp} ou {addStart}.",
    confirmInstall: "Confirme avec {install} – c’est fait !",
    samsungChoose: "Choisis {addPageTo}, puis {startScreen}.",
    firefoxChoose: "Choisis {install} ou {addStart}.",
    confirmAdd: "Confirme avec {add} – c’est fait !",
    openMenu: "Ouvre le menu de ton navigateur.",
    chooseAddStart: "Choisis {addStart} ou {installApp}.",
    confirm: "Confirme – c’est fait !",
  },
} satisfies Messages["install"];
