import {
  Copy,
  Ellipsis,
  EllipsisVertical,
  type LucideIcon,
  Menu,
  Share,
  Smartphone,
  SquarePlus,
} from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { clientI18n } from "@/i18n/client";
import type { Messages } from "@/i18n/types";
import { markInstalled } from "@/lib/install-hint";
import type { InstallPlatform } from "@/lib/install-platform";
import { clearInstallPrompt, takeInstallPrompt } from "@/lib/install-prompt";

type InstallHintProps = {
  open: boolean;
  platform: InstallPlatform;
  /** `installed`: über den nativen Dialog installiert */
  onClose: (installed: boolean) => void;
};

/** Beschriftung eines Browser-Buttons, wie er auf dem Gerät aussieht */
function Key({
  icon: Icon,
  children,
}: {
  icon?: LucideIcon;
  children?: ReactNode;
}) {
  return (
    <span className="mx-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-muted px-1.5 py-0.5 align-middle font-semibold text-foreground text-xs">
      {Icon ? <Icon aria-hidden="true" className="size-3.5" /> : null}
      {children}
    </span>
  );
}

type InstallMessages = Messages["install"];

const PLACEHOLDER = /\{(\w+)\}/;

/**
 * Satz aus dem Wörterbuch mit Buttons an den Platzhaltern
 * (`„Wähle {addHome}.“`), die Wortstellung bestimmt die Sprache
 */
function rich(template: string, parts: Record<string, ReactNode>): ReactNode {
  return template.split(PLACEHOLDER).map((piece, index) =>
    // ungerade Stellen sind Platzhalter
    index % 2 === 1 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: feste Reihenfolge
      <Fragment key={index}>{parts[piece] ?? `{${piece}}`}</Fragment>
    ) : (
      piece
    )
  );
}

/** Buttons und Menüpunkte des Browsers, wie sie auf dem Gerät aussehen */
function keyParts(
  keys: InstallMessages["keys"],
  menu: LucideIcon = Menu
): Record<string, ReactNode> {
  return {
    share: <Key icon={Share}>{keys.share}</Key>,
    more: <Key icon={Ellipsis} />,
    menu: <Key icon={menu} />,
    addHome: <Key icon={SquarePlus}>{keys.addHome}</Key>,
    add: <Key>{keys.add}</Key>,
    installApp: <Key>{keys.installApp}</Key>,
    addStart: <Key>{keys.addStart}</Key>,
    install: <Key>{keys.install}</Key>,
    addPageTo: <Key>{keys.addPageTo}</Key>,
    startScreen: <Key>{keys.startScreen}</Key>,
  };
}

type StepKey = keyof InstallMessages["steps"];

/** Schritte je Browser; `null`: nur im anderen Browser möglich */
function stepKeys({ kind, tablet }: InstallPlatform): StepKey[] | null {
  switch (kind) {
    case "ios-safari":
      return [
        tablet ? "safariShareTablet" : "safariSharePhone",
        "safariAddHome",
        "tapAddTopRight",
      ];
    case "ios-chrome":
      return ["chromeShare", "chooseAddHome", "tapAdd"];
    case "ios-edge":
      return ["edgeShare", "chooseAddHome", "tapAdd"];
    case "ios-firefox":
      return ["firefoxShare", "chooseAddHome", "tapAdd"];
    // Chrome und Edge auf Android: gleiche Schritte, Menü an anderer Stelle
    case "android-chrome":
      return ["tapMenuTopRight", "chooseInstallApp", "confirmInstall"];
    case "android-edge":
      return ["tapMenuBottom", "chooseInstallApp", "confirmInstall"];
    case "android-samsung":
      return ["tapMenuBottomRight", "samsungChoose", "tapAdd"];
    case "android-firefox":
      return ["tapMenu", "firefoxChoose", "confirmAdd"];
    case "android-other":
      return ["openMenu", "chooseAddStart", "confirm"];
    default:
      return null;
  }
}

/** Menü-Symbol des Browsers (Drei Punkte oben, unten oder Hamburger) */
function menuIcon(kind: InstallPlatform["kind"]): LucideIcon {
  if (kind === "android-chrome" || kind === "android-firefox") {
    return EllipsisVertical;
  }
  return kind === "android-edge" ? Ellipsis : Menu;
}

function steps(
  platform: InstallPlatform,
  t: InstallMessages
): ReactNode[] | null {
  const parts = keyParts(t.keys, menuIcon(platform.kind));
  return stepKeys(platform)?.map((key) => rich(t.steps[key], parts)) ?? null;
}

function StepList({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-3">
      {items.map((item, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: feste Reihenfolge
        <li className="flex gap-3 text-sm leading-relaxed" key={index}>
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground text-xs">
            {index + 1}
          </span>
          <span className="pt-0.5">{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** In-App-Browser & Co.: Link kopieren und im richtigen Browser öffnen */
function OpenElsewhere({
  browser,
  t,
}: {
  browser: string;
  t: InstallMessages;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.origin);
      setCopied(true);
    } catch {
      // Zwischenablage gesperrt: Adresse steht ja im Text
    }
  };
  return (
    <div className="space-y-4 pb-1 text-sm leading-relaxed">
      <p>
        {rich(t.openElsewhere, {
          host: <strong>{location.host}</strong>,
          browser,
        })}
      </p>
      <Button className="w-full" onClick={copy} variant="outline">
        <Copy />
        {copied ? t.linkCopied : t.copyLink}
      </Button>
    </div>
  );
}

export function InstallHint({ open, platform, onClose }: InstallHintProps) {
  // Nativer Dialog (Chrome, Edge, Samsung auf Android), falls angeboten
  const [nativePrompt] = useState(takeInstallPrompt);
  const t = clientI18n().t.install;
  const items = steps(platform, t);

  const install = async () => {
    if (!nativePrompt) {
      return;
    }
    clearInstallPrompt();
    await nativePrompt.prompt();
    const { outcome } = await nativePrompt.userChoice;
    if (outcome === "accepted") {
      markInstalled();
    }
    onClose(outcome === "accepted");
  };

  let body: ReactNode;
  if (nativePrompt) {
    body = <p className="text-sm leading-relaxed">{t.native}</p>;
  } else if (items) {
    body = <StepList items={items} />;
  } else {
    body = (
      <OpenElsewhere
        browser={platform.kind === "ios-unsupported" ? "Safari" : "Chrome"}
        t={t}
      />
    );
  }

  return (
    <Drawer
      onOpenChange={(next) => {
        if (!next) {
          onClose(false);
        }
      }}
      open={open}
    >
      <DrawerContent>
        <DrawerHeader className="items-center gap-3 pe-0 text-center">
          <div className="-rotate-6 inline-flex size-20 animate-float items-center justify-center rounded-blob bg-sky-soft text-sky">
            <Smartphone className="size-10" />
          </div>
          <DrawerTitle className="text-2xl">{t.title}</DrawerTitle>
          <DrawerDescription className="leading-relaxed">
            {platform.kind.startsWith("ios")
              ? t.descriptionIos
              : t.descriptionAndroid}
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody>{body}</DrawerBody>
        <DrawerFooter className={nativePrompt ? "flex-row" : ""}>
          {nativePrompt ? (
            <>
              <Button
                className="flex-1"
                onClick={() => onClose(false)}
                variant="outline"
              >
                {t.later}
              </Button>
              <Button className="flex-1" onClick={install}>
                {t.install}
              </Button>
            </>
          ) : (
            <Button onClick={() => onClose(false)} variant="outline">
              {items ? t.gotIt : t.later}
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
