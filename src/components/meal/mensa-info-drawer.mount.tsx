import { mountOnce } from "@/components/on-demand";
import { $mensaInfo, $mensaInfoOpen } from "@/stores/ui";
import { MensaInfoDrawer } from "./mensa-info-drawer";

/** Button, der den Drawer geöffnet hat: bekommt danach den Fokus zurück */
let returnFocus: HTMLElement | undefined;

/** Öffnet den Info-Drawer einer Mensa (Badge in mensa-status.astro) */
export function openMensaInfo({
  slug,
  name,
  returnFocus: trigger,
}: {
  slug: string;
  name: string;
  returnFocus?: HTMLElement;
}): void {
  returnFocus = trigger;
  mountOnce("mensa-info", () => (
    <MensaInfoDrawer getReturnFocus={() => returnFocus} />
  ));
  $mensaInfo.set({ slug, name });
  $mensaInfoOpen.set(true);
}
