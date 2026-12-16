import { useDroppable } from "@dnd-kit/core";
import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  SORT_KINDS,
  boxText,
  type Choice,
  type ChoiceSortCard,
  type SortKind,
} from "@/lib/choiceSort";
import type { Flash } from "@/lib/useChoiceSortRound";
import { cn } from "@/lib/utils";

/**
 * One of the two boxes (specs 093, 094): a drop target for the flying item and a button that sorts
 * it. After a sort it flashes right (✓) or wrong (✗) — never colour alone.
 */
export function ChoiceDropBox({
  kind,
  choice,
  card,
  disabled,
  flash,
  onSort,
}: {
  kind: SortKind;
  choice: Choice;
  /** The item being sorted or just missed: its verbs label the boxes. */
  card?: ChoiceSortCard;
  disabled: boolean;
  flash: Flash | null;
  onSort: (c: Choice) => void;
}) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: choice, disabled });
  const mine = flash?.box === choice ? flash : null;
  const config = SORT_KINDS[kind];
  const sentences = config.format === "GAP_SENTENCE";
  return (
    <button
      ref={setNodeRef}
      type="button"
      disabled={disabled}
      onClick={() => onSort(choice)}
      aria-label={
        sentences
          ? t("games.serEstar.boxLabel", { verb: boxText(kind, choice, card) })
          : t(
              `games.genderSort.boxLabel.${choice}` as "games.genderSort.boxLabel.EL",
            )
      }
      className={cn(
        "relative flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default sm:min-h-[9rem]",
        sentences ? "min-h-[5.5rem]" : "min-h-[7.5rem]",
        config.boxClass[choice],
        !disabled && "hover:border-solid",
        isOver && "scale-[1.03] border-solid ring-4 ring-primary/30",
        mine &&
          (mine.correct
            ? "animate-gender-pop border-solid border-emerald-500 motion-reduce:animate-none"
            : "animate-gender-pop border-solid border-rose-500 motion-reduce:animate-none"),
      )}
    >
      <span
        className={cn(
          "font-display font-bold",
          sentences ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl",
        )}
      >
        {boxText(kind, choice, card)}
      </span>
      <span className="text-xs opacity-70">
        {t(
          `games.${config.i18nKey}.keyHint.${choice}` as "games.genderSort.keyHint.EL",
        )}
      </span>
      {mine && (
        <span
          key={mine.key}
          aria-hidden
          className={cn(
            "absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-white",
            mine.correct ? "bg-emerald-600" : "bg-rose-600",
          )}
        >
          {mine.correct ? (
            <Check className="h-4 w-4" />
          ) : (
            <X className="h-4 w-4" />
          )}
        </span>
      )}
    </button>
  );
}
