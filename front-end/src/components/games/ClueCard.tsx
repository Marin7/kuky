import { Lightbulb } from "lucide-react";
import { useTranslation } from "react-i18next";

/** The word's description, shown as the clue for the whole round. */
export function ClueCard({ description }: { description: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
      <Lightbulb
        aria-hidden
        className="mt-0.5 h-5 w-5 shrink-0 text-amber-500"
      />
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
          {t("games.guessWord.clue")}
        </p>
        <p className="mt-1 break-words text-base leading-relaxed sm:text-lg">
          {description}
        </p>
      </div>
    </div>
  );
}
