import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { GameCompletedMark } from "@/components/games/GameCompletedMark";
import {
  GameProgressBar,
  GuestGamesNote,
} from "@/components/games/GamesProgress";
import {
  SORT_KINDS,
  type ChoiceSortListItem,
  type SortKind,
} from "@/lib/choiceSort";
import { useGuestGameProgress } from "@/lib/useGuestGameProgress";

/** The numbered set cards (specs 093, 094): number, topic and size — never an item or an answer. */
export function ChoiceSortList({
  kind,
  sets,
}: {
  kind: SortKind;
  sets: ChoiceSortListItem[];
}) {
  const { t } = useTranslation();
  const completedIds = useGuestGameProgress();
  const { i18nKey, routeSlug } = SORT_KINDS[kind];

  if (sets.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        {t(`games.${i18nKey}.emptyList`)}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-display text-lg font-semibold">
        {t("games.choiceSort.listTitle")}
      </h2>
      {completedIds && (
        <div className="flex flex-col gap-2">
          <GameProgressBar
            ids={sets.map((w) => w.id)}
            completedIds={completedIds}
          />
          <GuestGamesNote />
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {sets.map((w) => (
          <li key={w.id}>
            <Link
              to={`/juegos/${routeSlug}/$setId`}
              params={{ setId: w.id }}
              className="flex h-full flex-col items-center gap-1 rounded-xl border bg-card p-4 text-center shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-display text-lg font-semibold">
                {t("games.choiceSort.setN", { n: w.number })}
              </span>
              {w.topic && (
                <span className="break-words text-sm font-medium">
                  {w.topic}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {t(`games.${i18nKey}.itemCount`, { count: w.itemCount })}
              </span>
              {completedIds?.has(w.id) && <GameCompletedMark />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
