import { actions } from "astro:actions";
import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConsentProvider } from "@/components/consent/consent-provider";
import { StarRating } from "@/components/rating/star-rating";
import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { LoadingButton } from "@/components/ui/loading-button";
import { Textarea } from "@/components/ui/textarea";
import { labelClass } from "@/components/ui/variants";
import { clientI18n, fmt } from "@/i18n/client";
import { actionMessage } from "@/lib/action-message";
import { todayBerlin } from "@/lib/dates";
import { formatDay } from "@/lib/format";
import { $ratingDialogOpen } from "@/stores/ui";
import { useAtom } from "@/stores/use-atom";

export type ExistingRating = {
  value: number;
  value_price: number | null;
  value_quantity: number | null;
  value_taste: number | null;
  comment: string | null;
  updatedAt: Date;
};

export type RatingDialogProps = {
  mealId: string;
  mensaMealId: string;
  /** Gerichtsschlüssel der Ausgabe (eine Bewertung je Nutzer und Schlüssel) */
  dishKey: string;
  existing: ExistingRating | null;
  /** nach Speichern (neue Bewertung) bzw. Löschen (null) */
  onChange: (rating: ExistingRating | null) => void;
};

/**
 * Bewertungs-Dialog. Der Trigger ist der statische Button aus
 * rating-button.astro; die eigene Bewertung kommt von dort (wurde bereits
 * geladen, falls Consent erteilt ist).
 */
export function RatingDialog({
  mealId,
  mensaMealId,
  dishKey,
  existing,
  onChange,
}: RatingDialogProps) {
  const { t, locale } = clientI18n();
  const d = t.rating.dialog;
  const open = useAtom($ratingDialogOpen);
  const [submitting, setSubmitting] = useState(false);
  const [value, setValue] = useState<number>(existing?.value ?? 0);
  const [valuePrice, setValuePrice] = useState<number | undefined>(
    existing?.value_price ?? undefined
  );
  const [valueQuantity, setValueQuantity] = useState<number | undefined>(
    existing?.value_quantity ?? undefined
  );
  const [valueTaste, setValueTaste] = useState<number | undefined>(
    existing?.value_taste ?? undefined
  );
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [hasExistingRating, setHasExistingRating] = useState<Date | null>(
    existing?.updatedAt ?? null
  );
  const [deleting, setDeleting] = useState(false);

  const setOpen = (next: boolean) => $ratingDialogOpen.set(next);

  const resetForm = () => {
    setValue(0);
    setValuePrice(undefined);
    setValueQuantity(undefined);
    setValueTaste(undefined);
    setComment("");
    setHasExistingRating(null);
  };

  const handleSubmit = async () => {
    if (value === 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await actions.rating.submit({
        mealId,
        mensaMealId,
        value,
        valuePrice,
        valueQuantity,
        valueTaste,
        comment,
      });
      const result = response.data;

      if (result?.success) {
        const updatedAt = result.updatedAt ?? new Date();
        setHasExistingRating(updatedAt);
        setOpen(false);
        toast.success(result.message || d.saved);
        onChange({
          value,
          value_price: valuePrice ?? null,
          value_quantity: valueQuantity ?? null,
          value_taste: valueTaste ?? null,
          comment,
          updatedAt,
        });
      } else {
        toast.error(actionMessage(response, d.saveFailed));
      }
    } catch (error) {
      console.error("Error submitting rating:", error);
      toast.error(d.saveFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!(await confirm(d.confirmDelete))) {
      return;
    }

    setDeleting(true);
    try {
      const response = await actions.rating.delete({ dishKey });
      const result = response.data;

      if (result?.success) {
        resetForm();
        setOpen(false);
        toast.success(result.message || d.deleted);
        onChange(null);
      } else {
        toast.error(actionMessage(response, d.deleteFailed));
      }
    } catch (error) {
      console.error("Error deleting rating:", error);
      toast.error(d.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Drawer onOpenChange={setOpen} open={open}>
      <DrawerContent returnFocus="[data-rate-button]">
        <DrawerHeader>
          <DrawerTitle>{d.title}</DrawerTitle>
          <DrawerDescription>{d.description}</DrawerDescription>
        </DrawerHeader>

        <ConsentProvider>
          <DrawerBody className="space-y-4">
            <StarRating
              featured
              label={d.overall}
              onChange={setValue}
              value={value}
            />
            <div className="space-y-3">
              <StarRating
                label={t.rating.criteria.price}
                onChange={setValuePrice}
                value={valuePrice}
              />
              <StarRating
                label={t.rating.criteria.quantity}
                onChange={setValueQuantity}
                value={valueQuantity}
              />
              <StarRating
                label={t.rating.criteria.taste}
                onChange={setValueTaste}
                value={valueTaste}
              />
            </div>
            <div className="space-y-2 pt-1">
              <label className={labelClass} htmlFor="comment">
                {d.comment}
              </label>
              <Textarea
                aria-describedby="comment-hint"
                id="comment"
                maxLength={500}
                onChange={(e) => setComment(e.target.value)}
                placeholder={d.commentPlaceholder}
                rows={3}
                value={comment}
              />
              <p className="text-muted-foreground text-xs" id="comment-hint">
                {d.commentHint}
              </p>
            </div>
          </DrawerBody>

          <DrawerFooter className="gap-3">
            {hasExistingRating ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-muted/60 py-1.5 ps-4 pe-1.5">
                <p className="text-muted-foreground text-sm">
                  {fmt(d.existing, {
                    date: formatDay(
                      todayBerlin(hasExistingRating),
                      "numericLong",
                      locale
                    ),
                  })}
                </p>
                <Button
                  aria-label={d.delete}
                  disabled={deleting || submitting}
                  onClick={handleDelete}
                  size="icon-sm"
                  variant="destructive"
                >
                  {deleting ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Trash2 className="size-4" />
                  )}
                </Button>
              </div>
            ) : null}
            <div className="flex w-full gap-2">
              <Button
                disabled={submitting || deleting}
                onClick={() => setOpen(false)}
                variant="outline"
              >
                {d.cancel}
              </Button>
              <LoadingButton
                className="flex-1"
                disabled={value === 0 || deleting}
                loading={submitting}
                loadingText={d.saving}
                onClick={handleSubmit}
              >
                {d.save}
              </LoadingButton>
            </div>
          </DrawerFooter>
        </ConsentProvider>
      </DrawerContent>
    </Drawer>
  );
}
