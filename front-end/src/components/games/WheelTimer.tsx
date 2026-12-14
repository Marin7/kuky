import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatClock } from "@/lib/useCountdown";
import { cn } from "@/lib/utils";

const ANNOUNCE_AT = new Set([60, 30, 10]);

/** The time left as m:ss; warns in the last 30 s and is announced at 60, 30 and 10 s. */
export function WheelTimer({ secondsLeft }: { secondsLeft: number }) {
  const { t } = useTranslation();
  const [spoken, setSpoken] = useState("");
  const time = formatClock(secondsLeft);

  useEffect(() => {
    if (ANNOUNCE_AT.has(secondsLeft)) {
      setSpoken(
        t("games.letterWheel.sr.timeLeft", { time: formatClock(secondsLeft) }),
      );
    }
  }, [secondsLeft, t]);

  const warn = secondsLeft <= 30;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3 py-1 font-display text-lg font-semibold tabular-nums",
        warn
          ? secondsLeft <= 10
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
