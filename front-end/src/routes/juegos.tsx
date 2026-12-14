import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { GameCard } from "@/components/games/GameCard";
import { GamesSignInGate } from "@/components/games/GamesSignInGate";
import { GAMES, gamesIcon } from "@/lib/games";
import { seo } from "@/lib/seo";

// Games are for signed-in accounts (specs/091-guess-word-game): noindex, not in the sitemap.
export const Route = createFileRoute("/juegos")({
  head: () => ({
    meta: [
      ...seo({ title: "Juegos — Destino: Español", path: "/juegos" }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: JuegosPage,
});

function JuegosPage() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <header className="mb-8 flex items-center gap-4">
        <img src={gamesIcon} alt="" className="h-14 w-14" />
        <div>
          <h1 className="font-display text-3xl font-semibold md:text-4xl">
            {t("games.pageTitle")}
          </h1>
          <p className="mt-1 text-muted-foreground">{t("games.pageIntro")}</p>
        </div>
      </header>
      <GamesSignInGate>
        <div className="grid gap-4 md:grid-cols-2">
          {GAMES.map((g) => (
            <GameCard key={g.slug} game={g} />
          ))}
        </div>
      </GamesSignInGate>
    </div>
  );
}
