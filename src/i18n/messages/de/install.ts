/**
 * Hinweis „Speisly als App installieren“ (components/install/install-hint.tsx).
 * Platzhalter wie `{share}` werden zu Buttons, wie der Browser sie zeigt
 * (Beschriftung aus `keys`, bei `{menu}` und `{more}` nur ein Symbol).
 */
export default {
  title: "Speisly als App",
  descriptionIos:
    "Leg Speisly auf deinen Home-Bildschirm – dann ist der Speiseplan mit einem Tipp da, im Vollbild wie eine echte App.",
  descriptionAndroid:
    "Leg Speisly auf deinen Startbildschirm – dann ist der Speiseplan mit einem Tipp da, im Vollbild wie eine echte App.",
  /** Browser bietet einen eigenen Installations-Dialog an */
  native:
    "Ein Tipp genügt – Speisly landet als App auf deinem Startbildschirm.",
  later: "Später",
  install: "Installieren",
  gotIt: "Verstanden",
  /** In-App-Browser: `{host}` fett, `{browser}`: Safari oder Chrome */
  openElsewhere:
    "In diesem Browser klappt das leider nicht. Öffne {host} in {browser} – dort zeigen wir dir, wie es geht.",
  copyLink: "Link kopieren",
  linkCopied: "Link kopiert!",
  /** Beschriftungen der Buttons und Menüpunkte im Browser */
  keys: {
    share: "Teilen",
    addHome: "Zum Home-Bildschirm",
    add: "Hinzufügen",
    installApp: "App installieren",
    addStart: "Zum Startbildschirm hinzufügen",
    install: "Installieren",
    addPageTo: "Seite hinzufügen zu",
    startScreen: "Startbildschirm",
  },
  steps: {
    safariShareTablet: "Tippe oben rechts neben der Adresszeile auf {share}.",
    safariSharePhone: "Tippe unten auf {share} (ab iOS 26 erst auf {more}).",
    safariAddHome: "Scrolle etwas nach unten und wähle {addHome}.",
    tapAddTopRight: "Tippe oben rechts auf {add} – fertig!",
    chromeShare: "Tippe oben rechts in der Adresszeile auf {share}.",
    edgeShare: "Tippe unten auf {more} und dann auf {share}.",
    firefoxShare: "Tippe unten rechts auf {menu} und dann auf {share}.",
    chooseAddHome: "Wähle {addHome}.",
    tapAdd: "Tippe auf {add} – fertig!",
    tapMenu: "Tippe auf {menu}.",
    tapMenuTopRight: "Tippe oben rechts auf {menu}.",
    tapMenuBottom: "Tippe unten auf {menu}.",
    tapMenuBottomRight: "Tippe unten rechts auf {menu}.",
    chooseInstallApp: "Wähle {installApp} oder {addStart}.",
    confirmInstall: "Bestätige mit {install} – fertig!",
    samsungChoose: "Wähle {addPageTo} und dann {startScreen}.",
    firefoxChoose: "Wähle {install} oder {addStart}.",
    confirmAdd: "Bestätige mit {add} – fertig!",
    openMenu: "Öffne das Menü deines Browsers.",
    chooseAddStart: "Wähle {addStart} oder {installApp}.",
    confirm: "Bestätige – fertig!",
  },
};
