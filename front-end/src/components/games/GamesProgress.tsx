import { useTranslation } from "react-i18next";
import { Progress } from "@/components/ui/progress";

/** How many of a game's words, wheels or sets a signed-out visitor has completed here. */
export function GameProgressBar({
  ids,
  completedIds,
  className = "",
}: {
  ids: readonly string[];
  completedIds: ReadonlySet<string>;
  className?: string;
}) {
  const { t } = useTranslation();
  const total = ids.length;
  if (total === 0) return null;
  // Counted over the game's current list, so deleted rounds never count.
  const completed = ids.filter((id) => completedIds.has(id)).length;
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Progress
        value={Math.round((completed / total) * 100)}
        aria-label={t("games.progress.label", { completed, total })}
        className="h-1.5"
      />
      <p className="text-xs text-muted-foreground">
        {t("games.progress.count", { completed, total })}
      </p>
    </div>
  );
}

/** Tells a signed-out visitor that their games progress stays in this browser. */
export function GuestGamesNote() {
  const { t } = useTranslation();
  return (
    <p className="text-sm text-muted-foreground">
      {t("games.progress.guestNote")}
    </p>
  );
}
