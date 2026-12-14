import { Check, CircleDashed, X } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Right, wrong and pending counters, each with an icon and a text label. */
export function WheelScore({
  right,
  wrong,
  pending,
}: {
  right: number;
  wrong: number;
  pending: number;
}) {
  const { t } = useTranslation();
  const item = (
    icon: React.ReactNode,
    label: string,
    value: number,
    tone: string,
  ) => (
    <li
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${tone}`}
    >
      {icon}
      <span className="font-semibold tabular-nums">{value}</span>
      <span>{label}</span>
    </li>
  );
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2">
      {item(
        <Check aria-hidden className="h-4 w-4" />,
        t("games.letterWheel.score.right"),
        right,
        "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200",
      )}
      {item(
        <X aria-hidden className="h-4 w-4" />,
        t("games.letterWheel.score.wrong"),
        wrong,
        "bg-rose-100 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200",
      )}
      {item(
        <CircleDashed aria-hidden className="h-4 w-4" />,
        t("games.letterWheel.score.pending"),
        pending,
        "bg-muted text-foreground",
      )}
    </ul>
  );
}
