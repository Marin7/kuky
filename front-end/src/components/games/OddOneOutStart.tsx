import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { TIMER_CHOICES, type OddOneOutStart as Start } from "@/lib/oddOneOut";
import { cn } from "@/lib/utils";

/** Before a round: the set's title and size, the time limit (none/2/3/5 min), then Empezar. */
export function OddOneOutStart({
  start,
  groupCount,
  review,
  minutes,
  onMinutes,
  onStart,
}: {
  start: Start;
  /** Groups in this round: the whole set, or only the missed ones when reviewing. */
  groupCount: number;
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
          {t("games.oddOneOut.setN", { n: start.number })}
          {start.topic && (
            <span className="text-muted-foreground"> · {start.topic}</span>
          )}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {review && (
            <span className="font-medium text-foreground">
              {t("games.oddOneOut.review")} ·{" "}
            </span>
          )}
          {t("games.oddOneOut.groupCount", { count: groupCount })}
        </p>
      </div>

      <fieldset className="flex flex-col items-center gap-2">
        <legend className="mb-2 text-sm font-medium">
          {t("games.oddOneOut.duration")}
        </legend>
        <div className="flex flex-wrap justify-center gap-2" role="radiogroup">
          {TIMER_CHOICES.map((m) => {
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
                {m === 0
                  ? t("games.oddOneOut.noLimit")
                  : t("games.oddOneOut.minutes", { n: m })}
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
        {t("games.oddOneOut.start")}
      </Button>
    </div>
  );
}
