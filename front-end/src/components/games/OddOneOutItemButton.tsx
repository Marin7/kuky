import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { OddOneOutItem } from "@/lib/oddOneOut";
import { cn } from "@/lib/utils";

export type ItemState = "idle" | "pending" | "intruder" | "wrong" | "other";

/** One numbered item of a group (spec 095): colour and an icon show right and wrong. */
export function OddOneOutItemButton({
  item,
  number,
  state,
  disabled,
  onPick,
}: {
  item: OddOneOutItem;
  number: number;
  state: ItemState;
  disabled: boolean;
  onPick: (id: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPick(item.id)}
      className={cn(
        "flex min-h-16 w-full items-center gap-3 rounded-xl border-2 p-3 text-left text-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
        state === "idle" &&
          "bg-card enabled:hover:border-primary/60 enabled:hover:bg-accent/20",
        state === "pending" && "border-primary bg-primary/10",
        state === "intruder" &&
          "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100",
        state === "wrong" &&
          "border-rose-600 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-100",
        state === "other" && "bg-card opacity-60",
      )}
    >
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm tabular-nums">
        {number}
      </span>
      <span className="min-w-0 flex-1 break-words">{item.text}</span>
      {state === "intruder" && (
        <>
          <Check aria-hidden className="h-5 w-5 shrink-0" />
          <span className="sr-only">{t("games.oddOneOut.intruder")}</span>
        </>
      )}
      {state === "wrong" && (
        <>
          <X aria-hidden className="h-5 w-5 shrink-0" />
          <span className="sr-only">{t("games.oddOneOut.yourPick")}</span>
        </>
      )}
    </button>
  );
}
