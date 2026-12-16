import { Check, Repeat, RotateCcw, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { NextAction } from "@/components/games/RoundResult";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/useCountdown";
import type { ResultRow } from "@/lib/useOddOneOutRound";
import { cn } from "@/lib/utils";

/**
 * The end of a round (spec 095): counts, time used and every group — wrong ones first, then
 * unanswered, then right. An unanswered group shows its items only: its intruder was never told.
 */
export function OddOneOutResult({
  rows,
  usedSeconds,
  timedOut,
  missedCount,
  onPlayAgain,
  onReview,
  next,
}: {
  rows: ResultRow[];
  usedSeconds: number;
  timedOut: boolean;
  missedCount: number;
  onPlayAgain: () => void;
  onReview: () => void;
  next?: NextAction;
}) {
  const { t } = useTranslation();
  const right = rows.filter((r) => r.outcome === "RIGHT").length;
  const wrong = rows.filter((r) => r.outcome === "WRONG").length;
  const unanswered = rows.length - right - wrong;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">
          {timedOut
            ? t("games.oddOneOut.result.timeUp")
            : t("games.oddOneOut.result.title")}
        </h2>
        <p className="mt-2 font-medium">
          {t("games.oddOneOut.result.counts", { right, wrong, unanswered })}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("games.oddOneOut.result.timeUsed", {
            time: formatClock(usedSeconds),
          })}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {missedCount > 0 && (
          <Button type="button" onClick={onReview} className="gap-2">
            <Repeat aria-hidden className="h-4 w-4" />
            {t("games.oddOneOut.reviewMistakes")}
          </Button>
        )}
        <Button
          type="button"
          variant={missedCount > 0 ? "outline" : "default"}
          onClick={onPlayAgain}
          className="gap-2"
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.oddOneOut.playAgain")}
        </Button>
        {next && (
          <Button type="button" variant="outline" onClick={next.onClick}>
            {next.label}
          </Button>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {rows.map(({ group, itemIds, outcome, picked }) => (
          <li
            key={group.id}
            className={cn(
              "rounded-xl border p-3",
              outcome === "WRONG" && "bg-rose-50 dark:bg-rose-950/30",
              outcome === "UNANSWERED" && "bg-muted/40",
            )}
          >
            <p className="mb-2 text-sm font-medium">
              {outcome === "RIGHT" && (
                <span className="text-emerald-700 dark:text-emerald-300">
                  {t("games.oddOneOut.result.right")}
                </span>
              )}
              {outcome === "WRONG" && (
                <span className="text-rose-700 dark:text-rose-300">
                  {t("games.oddOneOut.result.wrong")}
                </span>
              )}
              {outcome === "UNANSWERED" && (
                <span className="text-muted-foreground">
                  {t("games.oddOneOut.result.unanswered")}
                </span>
              )}
            </p>
            <ul className="flex flex-wrap gap-2">
              {itemIds.map((id) => {
                const item = group.items.find((i) => i.id === id);
                const isIntruder = picked?.intruderId === id;
                const isBadPick = !isIntruder && picked?.pickedId === id;
                return (
                  <li
                    key={id}
                    className={cn(
                      "flex min-w-0 items-center gap-1 rounded-lg border bg-card px-2 py-1 break-words",
                      isIntruder &&
                        "border-emerald-600 bg-emerald-50 font-semibold dark:bg-emerald-950/40",
                      isBadPick &&
                        "border-rose-600 bg-rose-50 dark:bg-rose-950/40",
                    )}
                  >
                    {isIntruder && (
                      <>
                        <Check aria-hidden className="h-4 w-4 shrink-0" />
                        <span className="sr-only">
                          {t("games.oddOneOut.intruder")}:
                        </span>
                      </>
                    )}
                    {isBadPick && (
                      <>
                        <X aria-hidden className="h-4 w-4 shrink-0" />
                        <span className="sr-only">
                          {t("games.oddOneOut.yourPick")}:
                        </span>
                      </>
                    )}
                    <span className="min-w-0 break-words">{item?.text}</span>
                  </li>
                );
              })}
            </ul>
            {picked?.explanation && (
              <p className="mt-2 break-words text-sm text-muted-foreground">
                {picked.explanation}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
