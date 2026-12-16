import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatClock } from "@/lib/useCountdown";
import { cn } from "@/lib/utils";

type AnnounceKey =
  | "games.letterWheel.sr.timeLeft"
  | "games.choiceSort.sr.timeLeft"
  | "games.oddOneOut.sr.timeLeft";

/**
 * The time left as m:ss. It warns from `warnAt` seconds, pulses from `urgentAt`, and is read out
 * at the `announceAt` seconds. The defaults are La rueda de letras' (spec 092); The sorting games
 * (specs 093, 094) only warn in their last 10 s.
 */
export function WheelTimer({
  secondsLeft,
  warnAt = 30,
  urgentAt = 10,
  announceAt = [60, 30, 10],
  announceKey = "games.letterWheel.sr.timeLeft",
}: {
  secondsLeft: number;
  warnAt?: number;
  urgentAt?: number;
  announceAt?: readonly number[];
  announceKey?: AnnounceKey;
}) {
  const { t } = useTranslation();
  const [spoken, setSpoken] = useState("");
  const time = formatClock(secondsLeft);

  useEffect(() => {
    if (announceAt.includes(secondsLeft)) {
      setSpoken(t(announceKey, { time: formatClock(secondsLeft) }));
    }
    // announceAt is a constant per caller; comparing by value would add nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, t, announceKey]);

  const warn = secondsLeft <= warnAt;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-lg font-semibold tabular-nums",
        warn
          ? secondsLeft <= urgentAt
            ? "animate-pulse bg-rose-100 text-rose-800 motion-reduce:animate-none dark:bg-rose-950/50 dark:text-rose-200"
            : "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
          : "bg-muted",
      )}
    >
      <Timer aria-hidden className="h-4 w-4" />
      <span>
        <span className="sr-only">
          {t("games.letterWheel.timer.remaining")}:{" "}
        </span>
        {time}
      </span>
      <span className="sr-only" aria-live="polite">
        {spoken}
      </span>
    </div>
  );
}
