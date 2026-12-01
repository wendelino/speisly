import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { mountOnce } from "@/components/on-demand";

const Toaster = (props: ToasterProps) => (
  <Sonner
    className="toaster group"
    icons={{
      success: <CircleCheckIcon className="size-4" />,
      info: <InfoIcon className="size-4" />,
      warning: <TriangleAlertIcon className="size-4" />,
      error: <OctagonXIcon className="size-4" />,
      loading: <Loader2Icon className="size-4 animate-spin" />,
    }}
    richColors
    style={
      {
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "1.25rem",
      } as React.CSSProperties
    }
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
