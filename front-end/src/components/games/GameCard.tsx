import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import type { GameInfo } from "@/lib/games";

/** A game in the Juegos catalog: icon, name and one-sentence description. */
export function GameCard({ game }: { game: GameInfo }) {
  const { t } = useTranslation();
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
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold group-hover:text-primary">
              {t(game.nameKey)}
            </h2>
            <p className="mt-1 text-muted-foreground">
              {t(game.descriptionKey)}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
