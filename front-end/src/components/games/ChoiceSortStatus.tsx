import { Check, Layers, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { WheelTimer } from "@/components/games/WheelTimer";

const ANNOUNCE_AT = [30, 10] as const;

/** During a round: right ✓ / wrong ✗ / words left, and the countdown (warns in its last 10 s). */
export function ChoiceSortStatus({
  right,
  wrong,
  left,
  secondsLeft,
}: {
  right: number;
  wrong: number;
  left: number;
  secondsLeft: number | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <dl className="flex items-center gap-3 text-sm font-medium tabular-nums">
        <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
          <Check aria-hidden className="h-4 w-4" />
          <dt className="sr-only">{t("games.choiceSort.counts.right")}</dt>
          <dd>{right}</dd>
        </div>
        <div className="flex items-center gap-1 text-rose-700 dark:text-rose-300">
          <X aria-hidden className="h-4 w-4" />
          <dt className="sr-only">{t("games.choiceSort.counts.wrong")}</dt>
          <dd>{wrong}</dd>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Layers aria-hidden className="h-4 w-4" />
          <dt className="sr-only">{t("games.choiceSort.counts.left")}</dt>
          <dd>{left}</dd>
        </div>
      </dl>
      {secondsLeft !== null && (
        <WheelTimer
          secondsLeft={secondsLeft}
          warnAt={10}
          urgentAt={10}
          announceAt={ANNOUNCE_AT}
          announceKey="games.choiceSort.sr.timeLeft"
        />
      )}
    </div>
  );
}
