import {
  ArrowRight,
  Check,
  CircleDashed,
  PartyPopper,
  RotateCcw,
  X,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { WheelState } from "@/lib/letterWheel";
import { formatClock } from "@/lib/useCountdown";
import type { NextAction } from "./RoundResult";

interface Props {
  state: WheelState;
  /** Time left when the player finished early (timed games only). */
  timeLeftSeconds?: number | null;
  timedOut?: boolean;
  onPlayAgain: () => void;
  next?: NextAction;
}

/** End of a game: the counts, every letter with its word, and what to do next. */
export function WheelResult({
  state,
  timeLeftSeconds,
  timedOut,
  onPlayAgain,
  next,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
        <h2 className="flex items-center gap-2 font-display text-2xl font-semibold">
          <PartyPopper aria-hidden className="h-6 w-6 text-emerald-600" />
          {t("games.letterWheel.result.title")}
        </h2>
        {timedOut && (
          <p className="font-semibold text-rose-700 dark:text-rose-300">
            {t("games.letterWheel.result.timeUp")}
          </p>
        )}
        <p className="text-muted-foreground">
          {t("games.letterWheel.result.counts", {
            right: state.right,
            wrong: state.wrong,
            pending: state.pending,
          })}
        </p>
        {timeLeftSeconds != null && timeLeftSeconds > 0 && (
          <p className="text-sm text-muted-foreground">
            {t("games.letterWheel.result.timeLeft", {
              time: formatClock(timeLeftSeconds),
            })}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onPlayAgain}
            className="gap-2"
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            {t("games.letterWheel.playAgain")}
          </Button>
          {next && (
            <Button type="button" onClick={next.onClick} className="gap-2">
              {next.label}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      <table className="w-full table-fixed border-collapse text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="w-14 py-2 font-medium">
              {t("games.letterWheel.result.letter")}
            </th>
            <th scope="col" className="py-2 font-medium">
              {t("games.letterWheel.result.word")}
            </th>
            <th scope="col" className="w-[40%] py-2 font-medium">
              {t("games.letterWheel.result.state")}
            </th>
          </tr>
        </thead>
        <tbody>
          {state.letters.map((l) => (
            <tr key={l.letter} className="border-b align-top last:border-0">
              <th scope="row" className="py-2 font-display text-base font-bold">
                {l.letter}
              </th>
              <td className="break-words py-2">
                <span className="font-medium">{l.word}</span>
                {l.alternatives && l.alternatives.length > 0 && (
                  <span className="block text-xs text-muted-foreground">
                    {t("games.letterWheel.result.alsoAccepted", {
                      words: l.alternatives.join(", "),
                    })}
                  </span>
                )}
              </td>
              <td className="py-2">
                {l.state === "RIGHT" ? (
                  <span className="flex flex-col">
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                      <Check aria-hidden className="h-4 w-4 shrink-0" />
                      {t("games.letterWheel.result.right")}
                    </span>
                    {l.close && l.given && (
                      <span className="break-words text-xs text-muted-foreground">
                        {t(`games.letterWheel.result.given${l.close}`, {
                          answer: l.given,
                        })}
                      </span>
                    )}
                  </span>
                ) : l.state === "WRONG" ? (
                  <span className="flex flex-col">
                    <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                      <X aria-hidden className="h-4 w-4 shrink-0" />
                      {t("games.letterWheel.result.wrong")}
                    </span>
                    {l.given && (
                      <span className="break-words text-xs text-muted-foreground">
                        {t("games.letterWheel.result.given", {
                          answer: l.given,
                        })}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <CircleDashed aria-hidden className="h-4 w-4 shrink-0" />
                    {t("games.letterWheel.result.unanswered")}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
