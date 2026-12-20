import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { GameCompletedMark } from "@/components/games/GameCompletedMark";
import {
  GameProgressBar,
  GuestGamesNote,
} from "@/components/games/GamesProgress";
import type { LetterWheelListItem } from "@/lib/letterWheel";
import { useGuestGameProgress } from "@/lib/useGuestGameProgress";

/** The numbered wheel cards: number, topic and letter count — never a word or a clue. */
export function LetterWheelList({ wheels }: { wheels: LetterWheelListItem[] }) {
  const { t } = useTranslation();
  const completedIds = useGuestGameProgress();

  if (wheels.length === 0) {
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
        {t("games.letterWheel.empty")}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="font-display text-lg font-semibold">
        {t("games.letterWheel.listTitle")}
      </h2>
      {completedIds && (
        <div className="flex flex-col gap-2">
          <GameProgressBar
            ids={wheels.map((w) => w.id)}
            completedIds={completedIds}
          />
          <GuestGamesNote />
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {wheels.map((w) => (
          <li key={w.id}>
            <Link
              to="/juegos/rueda-de-letras/$wheelId"
              params={{ wheelId: w.id }}
              className="flex h-full flex-col items-center gap-1 rounded-xl border bg-card p-4 text-center shadow-sm transition-colors hover:border-primary/50 hover:bg-accent/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-display text-lg font-semibold">
                {t("games.letterWheel.wheelN", { n: w.number })}
              </span>
              {w.topic && (
                <span className="break-words text-sm font-medium">
                  {w.topic}
                </span>
              )}
              <span className="text-sm text-muted-foreground">
                {t("games.letterWheel.letters", { count: w.letterCount })}
              </span>
              {completedIds?.has(w.id) && <GameCompletedMark />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
