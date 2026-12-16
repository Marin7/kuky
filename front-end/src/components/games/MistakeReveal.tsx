import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ItemText } from "@/components/games/ItemText";
import { Button } from "@/components/ui/button";
import { SORT_KINDS, type SortKind } from "@/lib/choiceSort";
import type { Mistake } from "@/lib/useChoiceSortRound";
import { cn } from "@/lib/utils";

/** After a wrong sort: the item with its right answer and the teacher's note, then Continuar. */
export function MistakeReveal({
  kind,
  mistake,
  onContinue,
}: {
  kind: SortKind;
  mistake: Mistake;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus();
  }, [mistake]);
  const config = SORT_KINDS[kind];
  return (
    <div className="flex max-w-full flex-col items-center gap-2 rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-4 text-center dark:bg-rose-950/40 sm:px-6">
      <span className="flex items-center gap-1 text-sm font-medium text-rose-800 dark:text-rose-200">
        <X aria-hidden className="h-4 w-4" />
        {t(`games.${config.i18nKey}.mistakeTitle`)}
      </span>
      <span
        className={cn(
          "max-w-full break-words font-display font-semibold",
          config.format === "GAP_SENTENCE"
            ? "text-balance text-xl leading-snug sm:text-2xl"
            : "text-3xl sm:text-4xl",
        )}
      >
        <ItemText
          kind={kind}
          text={mistake.card.text}
          choice={mistake.choice}
          form={mistake.form}
          highlightClass="text-rose-700 dark:text-rose-300"
        />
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
        {t("games.choiceSort.continue")}
      </Button>
    </div>
  );
}
