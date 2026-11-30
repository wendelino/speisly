import { Cookie } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { clientI18n } from "@/i18n/client";
import { PRIVACY_POLICY_PATH, writeConsent } from "@/lib/cookies";

type ConsentDialogProps = {
  open: boolean;
  /** Zustimmung oder Ablehnung (Cookie ist dann gesetzt) */
  onConsent: (accepted: boolean) => void;
  /** ohne Entscheidung geschlossen (Wegziehen, Escape, Schließen-Button) */
  onDismiss: () => void;
  /** Fokus nach dem Schließen (siehe DrawerContent) */
  returnFocus?: string;
};

export function ConsentDialog({
  open,
  onConsent,
  onDismiss,
  returnFocus,
}: ConsentDialogProps) {
  const { t, href } = clientI18n();
  const d = t.consent.dialog;
  // Satz um den Link herum (Wortstellung je Sprache)
  const [before, after] = d.text.split("{link}");
  const handleConsent = (accepted: boolean) => {
    writeConsent(accepted);
    onConsent(accepted);
    toast.success(accepted ? d.saved : d.updated);
  };

  return (
    <Drawer
      onOpenChange={(next) => {
        if (!next) {
          onDismiss();
        }
      }}
      open={open}
    >
      <DrawerContent returnFocus={returnFocus}>
        <DrawerHeader className="items-center gap-3 pe-0 text-center">
          <div className="-rotate-6 inline-flex size-20 animate-float items-center justify-center rounded-blob bg-sun-soft text-sun">
            <Cookie className="size-10" />
          </div>
          <DrawerTitle className="text-2xl">{d.title}</DrawerTitle>
          <DrawerDescription className="leading-relaxed">
            {before}
            <a
              className="font-semibold text-primary underline-offset-4 hover:underline"
              href={href(PRIVACY_POLICY_PATH)}
            >
              {d.privacyLink}
            </a>
            {after}
          </DrawerDescription>
        </DrawerHeader>
        <DrawerFooter className="flex-row">
          <Button
            className="flex-1"
            onClick={() => handleConsent(false)}
            variant="outline"
          >
            {d.reject}
          </Button>
          <Button className="flex-1" onClick={() => handleConsent(true)}>
            {d.accept}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
