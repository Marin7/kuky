import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** What was right, the teacher's explanation and Continuar (focused after a wrong pick). */
export function OddOneOutFeedback({
  correct,
  intruder,
  explanation,
  onContinue,
}: {
  correct: boolean;
  intruder: string;
  explanation: string;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!correct) button.current?.focus();
  }, [correct]);
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p
        className={cn(
          "font-display text-lg font-semibold",
          correct
            ? "text-emerald-700 dark:text-emerald-300"
            : "text-rose-700 dark:text-rose-300",
        )}
      >
        {correct
          ? t("games.oddOneOut.correct")
          : t("games.oddOneOut.wrong", { intruder })}
      </p>
      {explanation && <p className="max-w-md break-words">{explanation}</p>}
      <Button ref={button} type="button" onClick={onContinue}>
        {t("games.oddOneOut.continue")}
      </Button>
    </div>
  );
}
