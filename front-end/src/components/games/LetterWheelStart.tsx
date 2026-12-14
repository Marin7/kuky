import { useState } from "react";
import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  TIMER_CHOICES,
  type LetterWheelStart as Start,
} from "@/lib/letterWheel";
import { cn } from "@/lib/utils";

/** Before a game: the wheel's title and size, the timer choice, then Empezar. */
export function LetterWheelStart({
  start,
  onStart,
}: {
  start: Start;
  onStart: (timerSeconds: number | null) => void;
}) {
  const { t } = useTranslation();
  const [timer, setTimer] = useState<number | null>(null);
  const choices: (number | null)[] = [null, ...TIMER_CHOICES];
  return (
    <div className="flex flex-col items-center gap-6 py-4 text-center">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          {t("games.letterWheel.wheelN", { n: start.number })}
          {start.topic && (
            <span className="text-muted-foreground"> · {start.topic}</span>
          )}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {t("games.letterWheel.letters", { count: start.letters.length })}
        </p>
      </div>

      <fieldset className="flex flex-col items-center gap-2">
        <legend className="mb-2 text-sm font-medium">
          {t("games.letterWheel.timer.label")}
        </legend>
        <div className="flex flex-wrap justify-center gap-2" role="radiogroup">
          {choices.map((c) => {
            const selected = timer === c;
            return (
              <button
                key={c ?? "none"}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTimer(c)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-accent/30",
                )}
              >
                {c === null
                  ? t("games.letterWheel.timer.none")
                  : t("games.letterWheel.timer.minutes", { n: c / 60 })}
              </button>
            );
          })}
        </div>
      </fieldset>

      <Button
        type="button"
        size="lg"
        onClick={() => onStart(timer)}
        className="gap-2"
      >
        <Play aria-hidden className="h-4 w-4" />
        {t("games.letterWheel.start")}
      </Button>
    </div>
  );
}
