import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { mountOnce } from "@/components/on-demand";

/**
 * Toast im Speisly-Look statt Sonner-Standard: weiße Karte mit weichem
 * Schatten wie die Gerichtskarten, Icon im farbigen Blob (Minze/Rose/Himmel/
 * Sonne je nach Typ), Titel in der Display-Schrift. `unstyled` lässt nur
 * Position und Animation von Sonner übrig, das Aussehen kommt hierher.
 */
const Toaster = (props: ToasterProps) => (
  <Sonner
    className="toaster group"
    gap={10}
    icons={{
      success: <CircleCheckIcon className="size-4" strokeWidth={2.5} />,
      info: <InfoIcon className="size-4" strokeWidth={2.5} />,
      warning: <TriangleAlertIcon className="size-4" strokeWidth={2.5} />,
      error: <OctagonXIcon className="size-4" strokeWidth={2.5} />,
      loading: (
        <Loader2Icon className="size-4 animate-spin" strokeWidth={2.5} />
      ),
    }}
    toastOptions={{
      unstyled: true,
      classNames: {
        toast:
          "group/toast flex w-(--width) items-center gap-3 rounded-3xl bg-card p-2.5 pe-4 text-foreground shadow-lift ring-1 ring-border/60",
        icon: "grid size-9 shrink-0 place-items-center rounded-blob bg-secondary text-primary group-data-[type=error]/toast:bg-rose-soft group-data-[type=error]/toast:text-rose group-data-[type=info]/toast:bg-sky-soft group-data-[type=info]/toast:text-sky group-data-[type=success]/toast:bg-mint-soft group-data-[type=success]/toast:text-mint group-data-[type=warning]/toast:bg-sun-soft group-data-[type=warning]/toast:text-sun",
        content: "flex min-w-0 flex-1 flex-col gap-0.5",
        title: "font-display font-semibold text-sm leading-snug tracking-tight",
        description: "text-muted-foreground text-xs leading-snug",
        actionButton:
          "shrink-0 rounded-full bg-primary px-3 py-1.5 font-semibold text-primary-foreground text-xs",
        cancelButton:
          "shrink-0 rounded-full bg-muted px-3 py-1.5 font-semibold text-muted-foreground text-xs",
      },
    }}
    {...props}
  />
);

/**
 * Ein gemeinsamer Toaster für alle Inseln (Bewertung, Cookie-Einstellungen):
 * Sonner zeigt jeden Toast in jedem gemounteten Toaster. Oben am
 * Zeilenende, bei Arabisch (rtl) also links. Hier statt in on-demand.tsx,
 * damit Sonner nicht in jedem Chunk landet, der mountOnce nutzt.
 */
export function mountToaster(): void {
  const rtl = document.documentElement.dir === "rtl";
  mountOnce("toaster", () => (
    <Toaster
      dir={rtl ? "rtl" : "ltr"}
      position={rtl ? "top-left" : "top-right"}
    />
  ));
}
