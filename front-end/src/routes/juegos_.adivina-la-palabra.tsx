import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  GamesSignInGate,
  GamesSignInInvitation,
} from "@/components/games/GamesSignInGate";
import { GuessWordList } from "@/components/games/GuessWordList";
import { Skeleton } from "@/components/ui/skeleton";
import { gameBySlug } from "@/lib/games";
import {
  getGuessWords,
  type ApiError,
  type GuessWordListItem,
} from "@/lib/guessWord";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/juegos_/adivina-la-palabra")({
  head: () => ({
    meta: [
      ...seo({
        title: "Adivina la palabra — Destino: Español",
        path: "/juegos/adivina-la-palabra",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GuessWordListPage,
});

function GuessWordListPage() {
  const { t } = useTranslation();
  const game = gameBySlug("adivina-la-palabra");
  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <Link
        to="/juegos"
        className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.guessWord.backToGames")}
      </Link>
      <header className="mb-8 flex items-start gap-4">
        <img src={game.icon} alt="" className="h-14 w-14 shrink-0" />
        <div>
          <h1 className="font-display text-3xl font-semibold md:text-4xl">
            {t(game.nameKey)}
          </h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            {t(game.howToKey)}
          </p>
        </div>
      </header>
      <GamesSignInGate>
        <WordsSection />
      </GamesSignInGate>
    </div>
  );
}

function WordsSection() {
  const { t } = useTranslation();
  const [words, setWords] = useState<GuessWordListItem[] | null>(null);
  const [error, setError] = useState<"signedOut" | "load" | null>(null);

  useEffect(() => {
    getGuessWords()
      .then(setWords)
      .catch((e: ApiError) =>
        setError(e?.status === 401 ? "signedOut" : "load"),
      );
  }, []);

  if (error === "signedOut") return <GamesSignInInvitation />;
  if (error === "load")
    return (
      <p className="text-center text-destructive">
        {t("games.guessWord.loadError")}
      </p>
    );
  if (!words)
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
    );
  return <GuessWordList words={words} />;
}
