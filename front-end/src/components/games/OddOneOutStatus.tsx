import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { WheelTimer } from "@/components/games/WheelTimer";

const ANNOUNCE_AT = [30, 10] as const;

/** During a round: the group's number, right ✓ / wrong ✗ and the countdown when timed. */
export function OddOneOutStatus({
  index,
  total,
  right,
  wrong,
  secondsLeft,
}: {
  index: number;
  total: number;
  right: number;
  wrong: number;
  secondsLeft: number | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm font-medium">
        {t("games.oddOneOut.groupProgress", { n: index + 1, total })}
      </p>
      <dl className="flex items-center gap-3 text-sm font-medium tabular-nums">
        <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
          <Check aria-hidden className="h-4 w-4" />
          <dt className="sr-only">{t("games.oddOneOut.counts.right")}</dt>
          <dd>{right}</dd>
        </div>
        <div className="flex items-center gap-1 text-rose-700 dark:text-rose-300">
          <X aria-hidden className="h-4 w-4" />
          <dt className="sr-only">{t("games.oddOneOut.counts.wrong")}</dt>
          <dd>{wrong}</dd>
        </div>
      </dl>
      {secondsLeft !== null && (
        <WheelTimer
          secondsLeft={secondsLeft}
          warnAt={10}
          urgentAt={10}
          announceAt={ANNOUNCE_AT}
          announceKey="games.oddOneOut.sr.timeLeft"
        />
      )}
    </div>
  );
}
