import { useDroppable } from "@dnd-kit/core";
import { Check, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { articleLabel, type Article } from "@/lib/genderSort";
import type { Flash } from "@/lib/useGenderSortRound";
import { cn } from "@/lib/utils";

/**
 * The "el" or "la" box (spec 093): a drop target for the flying word and a button that sorts it.
 * After a sort it flashes right (✓) or wrong (✗) — never colour alone.
 */
export function ArticleDropBox({
  article,
  disabled,
  flash,
  onSort,
}: {
  article: Article;
  disabled: boolean;
  flash: Flash | null;
  onSort: (a: Article) => void;
}) {
  const { t } = useTranslation();
  const { setNodeRef, isOver } = useDroppable({ id: article, disabled });
  const mine = flash?.box === article ? flash : null;
  return (
    <button
      ref={setNodeRef}
      type="button"
      disabled={disabled}
      onClick={() => onSort(article)}
      aria-label={t(`games.genderSort.boxLabel.${article}`)}
      className={cn(
        "relative flex min-h-[7.5rem] flex-1 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default sm:min-h-[9rem]",
        article === "EL"
          ? "border-sky-400 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-100"
          : "border-pink-400 bg-pink-50 text-pink-900 dark:bg-pink-950/40 dark:text-pink-100",
        !disabled && "hover:border-solid",
        isOver && "scale-[1.03] border-solid ring-4 ring-primary/30",
        mine &&
          (mine.correct
            ? "animate-gender-pop border-solid border-emerald-500 motion-reduce:animate-none"
            : "animate-gender-pop border-solid border-rose-500 motion-reduce:animate-none"),
      )}
    >
      <span className="font-display text-4xl font-bold sm:text-5xl">
        {articleLabel(article)}
      </span>
      <span className="text-xs opacity-70">
        {t(`games.genderSort.keyHint.${article}`)}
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
