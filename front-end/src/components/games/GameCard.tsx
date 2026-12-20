import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { GameProgressBar } from "@/components/games/GamesProgress";
import { Card, CardContent } from "@/components/ui/card";
import { getGameRoundIds, type GameInfo } from "@/lib/games";

/**
 * A game in the Juegos catalog: icon, name, one-sentence description and, for signed-out visitors
 * (`completedIds` given), how much of it they have completed in this browser.
 */
export function GameCard({
  game,
  completedIds,
}: {
  game: GameInfo;
  completedIds: ReadonlySet<string> | null;
}) {
  const { t } = useTranslation();
  const [ids, setIds] = useState<string[] | null>(null);
  const tracked = completedIds !== null;
  useEffect(() => {
    if (!tracked) return;
    let alive = true;
    getGameRoundIds(game.kind)
      .then((r) => alive && setIds(r))
      .catch(() => {
        // No progress shown; the card itself still works.
      });
    return () => {
      alive = false;
    };
  }, [tracked, game.kind]);
  return (
    <Link
      to={`/juegos/${game.slug}`}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full transition-shadow group-hover:shadow-md">
        <CardContent className="flex items-center gap-5 p-5">
          <img
            src={game.icon}
            alt=""
            className="h-24 w-24 shrink-0 md:h-28 md:w-28"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold group-hover:text-primary">
              {t(game.nameKey)}
            </h2>
            <p className="mt-1 text-muted-foreground">
              {t(game.descriptionKey)}
            </p>
            {completedIds && ids && (
              <GameProgressBar
                ids={ids}
                completedIds={completedIds}
                className="mt-3"
              />
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
