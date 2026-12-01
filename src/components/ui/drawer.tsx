import {
  Close as DialogClose,
  Content as DialogContent,
  Description as DialogDescription,
  Overlay as DialogOverlay,
  Portal as DialogPortal,
  Root as DialogRoot,
  Title as DialogTitle,
} from "@radix-ui/react-dialog";
import { XIcon } from "lucide-react";
import {
  AnimatePresence,
  animate,
  domMax,
  LazyMotion,
  m,
  type PanInfo,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { clientI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/**
 * Drawer: auf dem Handy ein Bottom-Sheet, das sich mit dem Finger nach unten
 * wegziehen lässt (Feder-Animation, Schwellen für Weg und Tempo), ab `sm` ein
 * zentrierter Dialog. Basis ist Radix Dialog: Fokusfalle, Escape, Klick auf
 * den Hintergrund und Scroll-Sperre bleiben erhalten; der Schließen-Button
 * ist immer da (Tastatur, Screenreader).
 *
 * Hintergrund für Screenreader sperren: Radix blendet ihn per `aria-hidden`
 * aus (Bibliothek aria-hidden), überspringt aber jeden Container mit
 * <script> oder [aria-live] – und Astro setzt Inline-Scripts in Kopf und
 * Inhalt. Deshalb zusätzlich `aria-modal` und `inert` auf dem Rest der Seite
 * (useInertBackground), solange ein Drawer offen ist.
 *
 * Langer Inhalt gehört in <DrawerBody>: Der scrollt selbst, Kopf und Fuß
 * bleiben stehen. Gezogen wird überall außer auf Bedienelementen und in einem
 * Body, der gerade scrollen kann.
 *
 * Verschachteln: ein <Drawer> innerhalb von <DrawerContent> öffnet sich über
 * dem äußeren; der äußere rückt dann etwas nach hinten (kleiner, auf dem
 * Handy mit Rand oben), Escape und Klick daneben schließen nur den inneren.
 */

/** Feder für Öffnen, Schließen und Zurückschnappen */
const SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 42,
  mass: 0.9,
} as const;
/** Schließt, wenn mehr als dieser Anteil der Höhe nach unten gezogen wurde … */
const CLOSE_DISTANCE_RATIO = 0.3;
/** … oder schneller als so viele px/s nach unten losgelassen wurde */
const CLOSE_VELOCITY = 400;
/** Widerstand beim Ziehen nach oben (0 = starr, 1 = folgt dem Finger) */
const UPWARD_ELASTICITY = 0.06;
/** Äußerer Drawer, solange ein verschachtelter offen ist */
const BEHIND_SCALE = 0.94;
/** … auf dem Handy so weit nach oben, dass sein Rand hinter dem inneren hervorschaut */
const BEHIND_LIFT = -14;
/** Auf diesen Elementen beginnt kein Ziehen (Tippen bleibt Tippen) */
const NO_DRAG =
  "button, a, input, textarea, select, label, [role='switch'], [role='checkbox'], [role='radio'], [role='slider'], [contenteditable='true'], [data-drawer-no-drag]";
const SHEET_QUERY = "(max-width: 639px)";

type DrawerContextValue = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Liegt in einem anderen Drawer */
  nested: boolean;
  /** Ein verschachtelter Drawer ist offen */
  childOpen: boolean;
  setChildOpen: (open: boolean) => void;
};
const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawer(): DrawerContextValue {
  const context = useContext(DrawerContext);
  if (!context) {
    throw new Error("Drawer components must be used within <Drawer>");
  }
  return context;
}

/** Bottom-Sheet (Handy) oder zentrierter Dialog (ab sm) */
function useIsSheet(): boolean {
  const [isSheet, setIsSheet] = useState(
    () =>
      typeof window !== "undefined" && window.matchMedia(SHEET_QUERY).matches
  );
  useEffect(() => {
    const query = window.matchMedia(SHEET_QUERY);
    const update = () => setIsSheet(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isSheet;
}

/**
 * Markiert Bodys, die gerade scrollen können (`data-scrollable`): Dort scrollt
 * der Finger den Inhalt (touch-action: pan-y), sonst zieht er den Drawer.
 * Callback-Ref, weil Radix den Inhalt erst einen Render später ins Portal
 * hängt; beobachtet Größe und Inhalt (z. B. Consent → Formular).
 */
function useScrollableBodies(): (root: HTMLElement | null) => void {
  const cleanup = useRef<(() => void) | null>(null);
  return useCallback((root: HTMLElement | null) => {
    cleanup.current?.();
    cleanup.current = null;
    if (!root) {
      return;
    }
    const bodies = () =>
      root.querySelectorAll<HTMLElement>("[data-drawer-body]");
    const update = () => {
      for (const body of bodies()) {
        body.toggleAttribute(
          "data-scrollable",
          body.scrollHeight > body.clientHeight + 1
        );
      }
    };
    const resize = new ResizeObserver(update);
    const observeAll = () => {
      resize.disconnect();
      resize.observe(root);
      for (const body of bodies()) {
        resize.observe(body);
        for (const child of body.children) {
          resize.observe(child);
        }
      }
      update();
    };
    const mutations = new MutationObserver(observeAll);
    mutations.observe(root, { childList: true, subtree: true });
    observeAll();
    cleanup.current = () => {
      resize.disconnect();
      mutations.disconnect();
    };
  }, []);
}

/** Offene (äußere) Drawer und die von ihnen gesperrten Elemente */
let modalCount = 0;
let inertElements: Element[] = [];
/** Bleiben bedienbar: Container der React-Inseln (Toaster, Dialoge; on-demand.tsx) */
const KEEP_ACTIVE = "[data-on-demand], script, style, template, link";

/**
 * Setzt `inert` auf alles direkt in <body> außer dem Drawer (Kopf, Inhalt,
 * Fuß, Hinweise). Verschachtelte Drawer liegen schon im gesperrten Zustand
 * des äußeren; mehrere offene zählen mit, entsperrt wird beim letzten.
 */
function useInertBackground(active: boolean): void {
  useEffect(() => {
    if (!active) {
      return;
    }
    modalCount += 1;
    if (modalCount === 1) {
      inertElements = [...document.body.children].filter(
        (element) =>
          !(
            element.matches(KEEP_ACTIVE) ||
            element.querySelector("[role='dialog']") ||
            element.hasAttribute("inert")
          )
      );
      for (const element of inertElements) {
        element.setAttribute("inert", "");
      }
    }
    return () => {
      modalCount -= 1;
      if (modalCount === 0) {
        for (const element of inertElements) {
          element.removeAttribute("inert");
        }
        inertElements = [];
      }
    };
  }, [active]);
}

function focusTarget(target: HTMLElement | string): void {
  const element =
    typeof target === "string"
      ? document.querySelector<HTMLElement>(target)
      : target;
  element?.focus();
}

function offscreenY(): number {
  return typeof window === "undefined" ? 1000 : window.innerHeight;
}

type DrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

function Drawer({ open, onOpenChange, children }: DrawerProps) {
  const parent = useContext(DrawerContext);
  const [childOpen, setChildOpen] = useState(false);
  // Dem äußeren Drawer melden, dass dieser offen ist (er rückt nach hinten)
  const setParentChildOpen = parent?.setChildOpen;
  useEffect(() => {
    if (!setParentChildOpen) {
      return;
    }
    setParentChildOpen(open);
    return () => setParentChildOpen(false);
  }, [open, setParentChildOpen]);
  // Während der Schließ-Animation ist der Drawer noch gemountet: Escape oder
  // ein Klick daneben dürfen ihn dann nicht ein zweites Mal „schließen“
  const change = (next: boolean) => {
    if (next !== open) {
      onOpenChange(next);
    }
  };
  return (
    <DrawerContext.Provider
      value={{
        open,
        onOpenChange: change,
        nested: parent !== null,
        childOpen,
        setChildOpen,
      }}
    >
      <DialogRoot onOpenChange={change} open={open}>
        {children}
      </DialogRoot>
    </DrawerContext.Provider>
  );
}

type DrawerContentProps = Omit<
  ComponentProps<typeof DialogContent>,
  "asChild" | "forceMount"
> & {
  showCloseButton?: boolean;
  /**
   * Bekommt nach dem Schließen den Fokus (Element oder Selektor): der Button
   * außerhalb von React, der den Drawer geöffnet hat – Radix kennt ihn nicht.
   */
  returnFocus?: HTMLElement | string;
};

function DrawerContent({
  className,
  children,
  showCloseButton = true,
  returnFocus,
  onCloseAutoFocus,
  ...props
}: DrawerContentProps) {
  const { open, onOpenChange, nested, childOpen } = useDrawer();
  const isSheet = useIsSheet();
  const reduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const observeBodies = useScrollableBodies();
  const setSheet = useCallback(
    (node: HTMLDivElement | null) => {
      sheetRef.current = node;
      observeBodies(node);
    },
    [observeBodies]
  );
  const y = useMotionValue(0);
  // Hintergrund wird mit dem Herunterziehen heller
  const overlayOpacity = useTransform(y, (value) => {
    const height = sheetRef.current?.offsetHeight || offscreenY();
    return 1 - Math.min(1, Math.max(0, value / height));
  });
  const transition = reduceMotion ? { duration: 0 } : SPRING;
  // Endet mit `open` (vor der Schließ-Animation): Der Fokus kann danach
  // zurück auf den auslösenden Button
  useInertBackground(open && !nested);

  const startDrag = (event: ReactPointerEvent) => {
    const target = event.target as HTMLElement;
    if (
      !isSheet ||
      target.closest(NO_DRAG) ||
      target.closest("[data-drawer-body][data-scrollable]")
    ) {
      return;
    }
    dragControls.start(event);
  };

  const endDrag = (_: unknown, info: PanInfo) => {
    const height = sheetRef.current?.offsetHeight ?? offscreenY();
    if (
      info.offset.y > height * CLOSE_DISTANCE_RATIO ||
      info.velocity.y > CLOSE_VELOCITY
    ) {
      onOpenChange(false);
    } else {
      animate(y, 0, transition);
    }
  };

  const closeAutoFocus = (event: Event) => {
    onCloseAutoFocus?.(event);
    if (returnFocus !== undefined && !event.defaultPrevented) {
      event.preventDefault();
      focusTarget(returnFocus);
    }
  };

  const sheetMotion = {
    initial: { y: offscreenY() },
    animate: childOpen
      ? { y: BEHIND_LIFT, scale: BEHIND_SCALE }
      : { y: 0, scale: 1 },
    exit: { y: offscreenY() },
  };
  const dialogMotion = {
    initial: { opacity: 0, scale: 0.96 },
    animate: { opacity: 1, scale: childOpen ? BEHIND_SCALE : 1 },
    exit: { opacity: 0, scale: 0.96 },
  };
  // Der äußere liegt schon abgedunkelt darunter: innen nur leicht
  const overlayTint = nested ? "bg-foreground/15" : "bg-foreground/35";
  const contentMotion = isSheet
    ? { ...sheetMotion, style: { y } }
    : dialogMotion;

  return (
    <LazyMotion features={domMax} strict>
      <AnimatePresence>
        {open ? (
          <DialogPortal forceMount>
            <DialogOverlay asChild forceMount>
              {isSheet ? (
                <m.div
                  className={cn("fixed inset-0 z-50", overlayTint)}
                  style={{ opacity: overlayOpacity }}
                />
              ) : (
                <m.div
                  animate={{ opacity: 1 }}
                  className={cn(
                    "fixed inset-0 z-50",
                    nested
                      ? "bg-foreground/15"
                      : "bg-foreground/30 backdrop-blur-[2px]"
                  )}
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  transition={
                    reduceMotion ? { duration: 0 } : { duration: 0.2 }
                  }
                />
              )}
            </DialogOverlay>
            <DialogContent
              aria-modal="true"
              asChild
              forceMount
              onCloseAutoFocus={closeAutoFocus}
              {...props}
            >
              <m.div
                className={cn(
                  "fixed z-50 flex origin-top flex-col bg-background shadow-lift outline-none sm:origin-center",
                  // Handy: Bottom-Sheet; der Nachlauf unten verdeckt die
                  // Seite, wenn der Drawer elastisch nach oben gezogen wird
                  "inset-x-0 bottom-0 max-h-[92dvh] touch-none rounded-t-3xl after:absolute after:inset-x-0 after:top-full after:h-[30vh] after:bg-background",
                  "sm:-translate-x-1/2 sm:-translate-y-1/2 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[85vh] sm:w-[calc(100%-2rem)] sm:max-w-md sm:touch-auto sm:rounded-3xl sm:after:hidden",
                  className
                )}
                drag={isSheet ? "y" : false}
                dragConstraints={{ top: 0 }}
                dragControls={dragControls}
                dragElastic={UPWARD_ELASTICITY}
                dragListener={false}
                dragMomentum={false}
                onDragEnd={endDrag}
                onPointerDown={startDrag}
                ref={setSheet}
                transition={transition}
                {...contentMotion}
              >
                <div
                  aria-hidden="true"
                  className="flex shrink-0 cursor-grab justify-center pt-3 pb-1 active:cursor-grabbing sm:hidden"
                  data-drawer-handle
                >
                  <div className="h-1.5 w-12 rounded-full bg-border" />
                </div>
                <div className="flex min-h-0 flex-1 flex-col gap-5 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 sm:pb-6">
                  {children}
                </div>
                {showCloseButton ? (
                  <DialogClose className="absolute end-4 top-4 inline-flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus:outline-none focus-visible:ring-[3px] focus-visible:ring-ring sm:end-5 sm:top-5 [&_svg]:size-4">
                    <XIcon />
                    <span className="sr-only">{clientI18n().t.ui.close}</span>
                  </DialogClose>
                ) : null}
              </m.div>
            </DialogContent>
          </DialogPortal>
        ) : null}
      </AnimatePresence>
    </LazyMotion>
  );
}

function DrawerHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-1.5 pe-10 text-start",
        className
      )}
      {...props}
    />
  );
}

/** Scrollt selbst, wenn der Inhalt höher ist als der Platz im Drawer */
function DrawerBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1",
        className
      )}
      data-drawer-body
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("flex shrink-0 flex-col gap-2", className)} {...props} />
  );
}

function DrawerTitle({
  className,
  ...props
}: ComponentProps<typeof DialogTitle>) {
  return (
    <DialogTitle
      className={cn("font-bold font-display text-xl leading-tight", className)}
      {...props}
    />
  );
}

function DrawerDescription({
  className,
  ...props
}: ComponentProps<typeof DialogDescription>) {
  return (
    <DialogDescription
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
};
