import { Star } from "lucide-react";
import { useState } from "react";
import { clientI18n, count } from "@/i18n/client";
import { cn } from "@/lib/utils";

const STARS = [1, 2, 3, 4, 5] as const;

type StarRatingProps = {
  label: string;
  value: number | undefined;
  onChange: (value: number) => void;
  /** große Sterne mit Stimmungs-Text (für die Gesamtbewertung) */
  featured?: boolean;
};

/**
 * Sterne-Eingabe (1–5) mit Hover-Vorschau. Die Reihe folgt der
 * Leserichtung: bei `dir="rtl"` füllen sich die Sterne von rechts.
 */
export function StarRating({
  label,
  value = 0,
  onChange,
  featured = false,
}: StarRatingProps) {
  const { t, locale } = clientI18n();
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const mood = STARS.find((star) => star === shown);

  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-3",
        featured
          ? "flex-col rounded-2xl bg-muted/60 px-4 py-4 sm:flex-row"
          : "px-1"
      )}
    >
      <div className={featured ? "text-center sm:text-start" : ""}>
        <p className={cn("font-semibold", featured ? "text-base" : "text-sm")}>
          {label}
        </p>
        {featured ? (
          <p className="h-5 text-muted-foreground text-sm">
            {mood ? t.rating.stars.moods[mood] : ""}
          </p>
        ) : null}
      </div>
      <fieldset aria-label={label} className="flex">
        {STARS.map((star) => {
          const on = star <= shown;
          return (
            <button
              aria-label={count(t.rating.stars.star, star, locale)}
              aria-pressed={star === value}
              className="rounded-full p-0.5 outline-none transition-transform duration-150 hover:scale-115 focus-visible:ring-[3px] focus-visible:ring-ring active:scale-90"
              key={star}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHover(star)}
              onMouseLeave={() => setHover(0)}
              type="button"
            >
              <Star
                className={cn(
                  "transition-colors duration-150",
                  featured ? "size-8" : "size-6",
                  on ? "fill-gold text-gold" : "fill-card text-border"
                )}
              />
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
