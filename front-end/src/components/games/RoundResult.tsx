import { PartyPopper, RotateCcw, ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface NextAction {
  label: string;
  onClick: () => void;
}

interface Props {
  won: boolean;
  onRestart: () => void;
  nextAction?: NextAction;
}

/** End of a round: won or lost banner, then "Jugar otra vez" and (when given) "Siguiente". */
export function RoundResult({ won, onRestart, nextAction }: Props) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-4 rounded-xl border p-5 text-center",
        won
          ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30"
          : "border-rose-200 bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/30",
      )}
    >
      <div>
        <p className="flex items-center justify-center gap-2 font-display text-2xl font-semibold">
          {won && (
            <PartyPopper aria-hidden className="h-6 w-6 text-emerald-600" />
          )}
          {won ? t("games.guessWord.won") : t("games.guessWord.lost")}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {won ? t("games.guessWord.wonBody") : t("games.guessWord.lostBody")}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onRestart}
          className="gap-2"
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.guessWord.playAgain")}
        </Button>
        {nextAction && (
          <Button type="button" onClick={nextAction.onClick} className="gap-2">
            {nextAction.label}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
