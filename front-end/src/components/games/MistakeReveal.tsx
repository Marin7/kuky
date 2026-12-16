import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { articleLabel } from "@/lib/genderSort";
import type { Mistake } from "@/lib/useGenderSortRound";

/** After a wrong sort: the word with its right article and the teacher's note, then Continuar. */
export function MistakeReveal({
  mistake,
  onContinue,
}: {
  mistake: Mistake;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus();
  }, [mistake]);
  return (
    <div className="flex max-w-full flex-col items-center gap-2 rounded-2xl border-2 border-rose-400 bg-rose-50 px-6 py-4 text-center dark:bg-rose-950/40">
      <span className="flex items-center gap-1 text-sm font-medium text-rose-800 dark:text-rose-200">
        <X aria-hidden className="h-4 w-4" />
        {t("games.genderSort.mistakeTitle")}
      </span>
      <span className="break-words font-display text-3xl font-semibold sm:text-4xl">
        <strong className="text-rose-700 dark:text-rose-300">
          {articleLabel(mistake.article)}
        </strong>{" "}
        {mistake.card.word}
      </span>
      {mistake.card.hint && (
        <span className="text-sm text-muted-foreground">
          {mistake.card.hint}
        </span>
      )}
      {mistake.note && (
        <p className="max-w-sm break-words text-sm">{mistake.note}</p>
      )}
      <Button ref={button} type="button" size="sm" onClick={onContinue}>
        {t("games.genderSort.continue")}
      </Button>
    </div>
  );
}
