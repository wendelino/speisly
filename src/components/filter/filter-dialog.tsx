import {
  ArrowDownWideNarrow,
  ArrowUpDown,
  ArrowUpNarrowWide,
  Check,
  ChevronDown,
  EggFried,
  Leaf,
  ShieldBan,
  Star,
  Utensils,
} from "lucide-react";
import { type ComponentType, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { clientI18n, count, fmt } from "@/i18n/client";
import type { ClientMessages as Texts } from "@/i18n/client-namespaces";
import { ALLERGEN_CODES, type AllergenCode } from "@/lib/allergens";
import { cn } from "@/lib/utils";
import {
  $filters,
  type SortMode,
  setHiddenAllergens,
  setSelectedMensen,
  setShowVegan,
  setShowVeggie,
  setSort,
} from "@/stores/filters";
import { $filterDialogOpen } from "@/stores/ui";
import { useAtom } from "@/stores/use-atom";

type Diet = "all" | "veggie" | "vegan";

/** Ernährungsformen; Bezeichnungen aus `food.diet` und `filter.dialog` */
const DIETS: {
  value: Diet;
  label: (t: Texts) => string;
  Icon: ComponentType<{ className?: string }>;
  tint: string;
}[] = [
  {
    value: "all",
    label: (t) => t.filter.dialog.dietAll,
    Icon: Utensils,
    tint: "text-primary",
  },
  {
    value: "veggie",
    label: (t) => t.food.diet.veggie,
    Icon: EggFried,
    tint: "text-sun",
  },
  {
    value: "vegan",
    label: (t) => t.food.diet.vegan,
    Icon: Leaf,
    tint: "text-mint",
  },
];

const SORTS: {
  value: SortMode;
  key: keyof Texts["filter"]["dialog"]["sorts"];
  Icon: ComponentType<{ className?: string }>;
}[] = [
  { value: "default", key: "default", Icon: ArrowUpDown },
  { value: "price-asc", key: "priceAsc", Icon: ArrowUpNarrowWide },
  { value: "price-desc", key: "priceDesc", Icon: ArrowDownWideNarrow },
  { value: "rating", key: "rating", Icon: Star },
];

/**
 * Ernährungsform und Sortierung als zwei Auswahllisten nebeneinander.
 * Die Sortierung wirkt per CSS (lib/filters/boot.ts).
 */
function DietAndSort({
  diet,
  onDiet,
  sort,
}: {
  diet: Diet;
  onDiet: (value: Diet) => void;
  sort: SortMode;
}) {
  const { t } = clientI18n();
  return (
    <section className="grid grid-cols-2 gap-3">
      <div className="min-w-0 space-y-2">
        <h3 className="font-display font-semibold text-sm" id="diet-label">
          {t.filter.dialog.diet}
        </h3>
        <Select onValueChange={(value) => onDiet(value as Diet)} value={diet}>
          <SelectTrigger
            aria-labelledby="diet-label diet-select"
            id="diet-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DIETS.map(({ value, label, Icon, tint }) => (
              <SelectItem key={value} value={value}>
                <Icon className={cn("size-4 shrink-0", tint)} />
                {label(t)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="min-w-0 space-y-2">
        <h3 className="font-display font-semibold text-sm" id="sort-label">
          {t.filter.dialog.sort}
        </h3>
        <Select
          onValueChange={(value) => setSort(value as SortMode)}
          value={sort}
        >
          <SelectTrigger
            aria-labelledby="sort-label sort-select"
            id="sort-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORTS.map(({ value, key, Icon }) => (
              <SelectItem key={value} value={value}>
                <Icon className="size-4 shrink-0 text-muted-foreground" />
                {t.filter.dialog.sorts[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </section>
  );
}

/**
 * Allergene als aufklappbarer Unterbereich: zu, solange nichts gewählt ist;
 * die Kopfzeile fasst die Auswahl zusammen.
 */
function AllergenSection({ hidden }: { hidden: AllergenCode[] }) {
  const { t } = clientI18n();
  const a = t.filter.dialog.allergens;
  const [expanded, setExpanded] = useState(hidden.length > 0);
  const labels = ALLERGEN_CODES.filter((code) => hidden.includes(code)).map(
    (code) => t.food.allergens[code].label
  );
  const toggle = (code: AllergenCode) =>
    setHiddenAllergens(
      hidden.includes(code)
        ? hidden.filter((c) => c !== code)
        : [...hidden, code]
    );

  return (
    <section className="rounded-2xl bg-muted/60 p-1.5">
      <button
        aria-controls="allergen-list"
        aria-expanded={expanded}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start outline-none transition-colors hover:bg-card/70 focus-visible:ring-[3px] focus-visible:ring-ring"
        onClick={() => setExpanded((v) => !v)}
        type="button"
      >
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full transition-colors",
            hidden.length > 0
              ? "bg-rose-soft text-rose"
              : "bg-card text-muted-foreground shadow-soft"
          )}
        >
          <ShieldBan className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display font-semibold text-sm">
            {a.title}
          </span>
          <span className="block truncate text-muted-foreground text-xs">
            {labels.length === 0
              ? a.none
              : fmt(a.without, { list: labels.join(a.separator) })}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-300",
            expanded ? "rotate-180" : ""
          )}
        />
      </button>
      {expanded ? (
        <div className="space-y-2 p-1.5 pt-2" id="allergen-list">
          <p className="px-1 text-muted-foreground text-xs leading-relaxed">
            {a.disclaimer}
          </p>
          <ul className="grid grid-cols-2 gap-1.5">
            {ALLERGEN_CODES.map((code) => {
              const { label, hint } = t.food.allergens[code];
              const checked = hidden.includes(code);
              return (
                <li key={code}>
                  <button
                    aria-pressed={checked}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-start outline-none ring-1 transition-[background-color,color,box-shadow] duration-200 focus-visible:ring-[3px] focus-visible:ring-ring active:scale-[0.98]",
                      checked
                        ? "bg-rose-soft text-rose ring-rose/30"
                        : "bg-card text-foreground ring-transparent hover:bg-accent"
                    )}
                    onClick={() => toggle(code)}
                    type="button"
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-md font-bold text-[0.65rem] ring-1 transition-colors",
                        checked
                          ? "bg-rose text-white ring-rose"
                          : "bg-muted text-muted-foreground ring-border"
                      )}
                    >
                      {checked ? (
                        <Check className="size-3.5" />
                      ) : (
                        <span>{code}</span>
                      )}
                    </span>
                    <span className="min-w-0 leading-tight">
                      <span className="block font-semibold text-xs">
                        {label}
                      </span>
                      {hint ? (
                        <span className="block truncate text-[0.65rem] opacity-70">
                          {hint}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {hidden.length > 0 ? (
            <Button
              className="w-full"
              onClick={() => setHiddenAllergens([])}
              size="sm"
              variant="outline"
            >
              {a.reset}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/**
 * Filter-Dialog (Ernährungsform, Allergene, Sortierung und Mensen). Wird erst geladen,
 * wenn jemand den Filter-Button benutzt (filter-fab.astro).
 */
export function FilterDialog({ mensen }: { mensen: Mensa[] }) {
  const { t, locale } = clientI18n();
  const d = t.filter.dialog;
  const { selectedMensen, showVeggie, showVegan, hiddenAllergens, sort } =
    useAtom($filters);
  const open = useAtom($filterDialogOpen);
  const diet: Diet = showVegan ? "vegan" : showVeggie ? "veggie" : "all";

  const selectDiet = (value: Diet) => {
    setShowVeggie(value === "veggie");
    setShowVegan(value === "vegan");
  };

  const toggleMensa = (mensaId: string) => {
    setSelectedMensen(
      selectedMensen.includes(mensaId)
        ? selectedMensen.filter((id) => id !== mensaId)
        : [...selectedMensen, mensaId]
    );
  };

  return (
    <Drawer onOpenChange={(v) => $filterDialogOpen.set(v)} open={open}>
      <DrawerContent returnFocus="[data-filter-fab]">
        <DrawerHeader>
          <DrawerTitle>{d.title}</DrawerTitle>
          <DrawerDescription>{d.description}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody className="space-y-6">
          <DietAndSort
            diet={diet}
            onDiet={selectDiet}
            sort={sort ?? "default"}
          />

          <AllergenSection hidden={hiddenAllergens} />

          <section className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display font-semibold text-sm">
                {d.mensen.title}
              </h3>
              <p className="text-muted-foreground text-xs">
                {selectedMensen.length === 0
                  ? d.mensen.none
                  : count(d.mensen.selected, selectedMensen.length, locale)}
              </p>
            </div>
            <ul className="space-y-1.5 rounded-2xl bg-muted/60 p-1.5">
              {mensen.map((mensa) => {
                const checked = selectedMensen.includes(mensa.id);
                const rowClass = checked ? "bg-card shadow-soft" : "";
                return (
                  <li key={mensa.id}>
                    <div
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 font-medium text-sm transition-colors",
                        rowClass
                      )}
                    >
                      <span id={`mensa-${mensa.id}`}>{mensa.name}</span>
                      <Switch
                        aria-labelledby={`mensa-${mensa.id}`}
                        checked={checked}
                        onCheckedChange={() => toggleMensa(mensa.id)}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex gap-2 pb-3 sm:pb-1">
              <Button
                className="flex-1"
                onClick={() => setSelectedMensen(mensen.map((m) => m.id))}
                size="sm"
                variant="outline"
              >
                {d.mensen.selectAll}
              </Button>
              <Button
                className="flex-1"
                onClick={() => setSelectedMensen([])}
                size="sm"
                variant="outline"
              >
                {d.mensen.deselectAll}
              </Button>
            </div>
          </section>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
