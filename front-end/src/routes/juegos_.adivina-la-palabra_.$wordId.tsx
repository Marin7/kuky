import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GamesSignInGate } from "@/components/games/GamesSignInGate";
import { GuessWordBoard } from "@/components/games/GuessWordBoard";
import type { NextAction } from "@/components/games/RoundResult";
import { getGuessWords, type GuessWordListItem } from "@/lib/guessWord";
import { seo } from "@/lib/seo";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/adivina-la-palabra_/$wordId")({
  head: () => ({
    meta: [
      ...seo({
        title: "Adivina la palabra — Destino: Español",
        path: "/juegos/adivina-la-palabra",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GuessWordPlayPage,
});

function GuessWordPlayPage() {
  const { t } = useTranslation();
  const { wordId } = Route.useParams();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/juegos/adivina-la-palabra"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.guessWord.backToList")}
      </Link>
      <GamesSignInGate>
        <PlayWithNext wordId={wordId} />
      </GamesSignInGate>
    </div>
  );
}

function PlayWithNext({ wordId }: { wordId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [words, setWords] = useState<GuessWordListItem[] | null>(null);

  useEffect(() => {
    getGuessWords()
      .then(setWords)
      .catch(() => setWords(null));
  }, []);

  const nextAction = useMemo<NextAction | undefined>(() => {
    if (!words) return undefined;
    const go = (id: string) =>
      navigate({
        to: "/juegos/adivina-la-palabra/$wordId",
        params: { wordId: id },
      });
    const index = words.findIndex((w) => w.id === wordId);
    const next = index >= 0 ? words[index + 1] : undefined;
    return next
      ? { label: t("games.guessWord.next"), onClick: () => go(next.id) }
      : {
          label: t("games.guessWord.backToList"),
          onClick: () => navigate({ to: "/juegos/adivina-la-palabra" }),
        };
  }, [words, wordId, navigate, t]);

  // Keyed by word: a new word always starts a fresh round.
  return (
    <GuessWordBoard key={wordId} wordId={wordId} nextAction={nextAction} />
  );
}
