import { CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

/** "Completado" on the card of a word, wheel or set already completed in this browser. */
export function GameCompletedMark() {
  const { t } = useTranslation();
  return (
    <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs font-medium text-green-700 dark:text-green-500">
      <CheckCircle2 aria-hidden className="h-4 w-4" />
      {t("games.progress.cardCompleted")}
    </span>
  );
}
