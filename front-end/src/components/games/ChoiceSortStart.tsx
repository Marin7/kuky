import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DURATION_CHOICES,
  SORT_KINDS,
  type ChoiceSortStart as Start,
} from "@/lib/choiceSort";
import { cn } from "@/lib/utils";

/** Before a round: the set's title and size, the round length (1/2/3 min), then Empezar. */
export function ChoiceSortStart({
  start,
  itemCount,
  review,
  minutes,
  onMinutes,
  onStart,
}: {
  start: Start;
  /** Items in this round: the whole set, or only the missed ones when reviewing. */
  itemCount: number;
  review: boolean;
  minutes: number;
  onMinutes: (m: number) => void;
  onStart: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-6 py-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          {t("games.choiceSort.setN", { n: start.number })}
          {start.topic && (
            <span className="text-muted-foreground"> · {start.topic}</span>
          )}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {review && (
            <span className="font-medium text-foreground">
              {t("games.choiceSort.review")} ·{" "}
            </span>
          )}
          {t(`games.${SORT_KINDS[start.kind].i18nKey}.itemCount`, {
            count: itemCount,
          })}
        </p>
      </div>

      <fieldset className="flex flex-col items-center gap-2">
        <legend className="mb-2 text-sm font-medium">
          {t("games.choiceSort.duration")}
        </legend>
        <div className="flex flex-wrap justify-center gap-2" role="radiogroup">
          {DURATION_CHOICES.map((m) => {
            const selected = minutes === m;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onMinutes(m)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent/30",
                )}
              >
                {t("games.choiceSort.minutes", { n: m })}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Button
        type="button"
        size="lg"
        onClick={onStart}
        className="gap-2"
        autoFocus
      >
        <Play aria-hidden className="h-4 w-4" />
        {t("games.choiceSort.start")}
      </Button>
    </div>
  );
}
