import { Link } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGuessWordRound } from "@/lib/useGuessWordRound";
import { useRecordGameCompletion } from "@/lib/useGuestGameProgress";
import { ClueCard } from "./ClueCard";
import { LetterKeyboard } from "./LetterKeyboard";
import { LivesHearts } from "./LivesHearts";
import { RoundResult, type NextAction } from "./RoundResult";
import { SolveForm } from "./SolveForm";
import { WordTiles } from "./WordTiles";

interface Props {
  wordId: string;
  nextAction?: NextAction;
}

/** A round of "Adivina la palabra": clue, tiles, lives, keyboard and Resolver, then the result. */
export function GuessWordBoard({ wordId, nextAction }: Props) {
  const { t } = useTranslation();
  const {
    start,
    round,
    error,
    announcement,
    pendingLetters,
    guessLetter,
    solve,
    restart,
  } = useGuessWordRound(wordId);
  // Guessing the word completes it; a lost round does not.
  useRecordGameCompletion(wordId, round?.status === "WON");

  if (error === "gone") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-lg">{t("games.guessWord.gone")}</p>
          <Button asChild variant="outline">
            <Link to="/juegos/adivina-la-palabra">
              {t("games.guessWord.backToList")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!start || !round) {
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-5 p-6">
          <span className="sr-only">{t("games.guessWord.loading")}</span>
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="mx-auto h-14 w-3/4" />
          <Skeleton className="h-36 w-full" />
        </CardContent>
      </Card>
    );
  }

  const ended = round.status !== "PLAYING";
  const blocked = error === "changed";

  return (
    <Card className="overflow-hidden">
      <CardContent className="flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-xl font-semibold sm:text-2xl">
            {t("games.guessWord.boardTitle", { n: start.number })}
          </h1>
          <LivesHearts livesLeft={round.livesLeft} max={round.maxLives} />
        </div>

        <ClueCard description={start.description} />

        {/* Only a lost round marks the letters the player missed. */}
        <WordTiles
          tiles={round.tiles}
          found={round.status === "LOST" ? round.found : undefined}
        />

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>

        {blocked ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-center dark:border-amber-900/60 dark:bg-amber-950/30">
            <p role="alert">{t("games.guessWord.changed")}</p>
            <Button type="button" onClick={restart} className="gap-2">
              <RotateCcw aria-hidden className="h-4 w-4" />
              {t("games.guessWord.playAgain")}
            </Button>
          </div>
        ) : ended ? (
          <RoundResult
            won={round.status === "WON"}
            onRestart={restart}
            nextAction={nextAction}
          />
        ) : (
          <>
            <LetterKeyboard
              tried={round.tried}
              pending={pendingLetters}
              disabled={false}
              onLetter={guessLetter}
            />
            <SolveForm
              disabled={false}
              wrongWords={round.wrongWords}
              onSolve={solve}
            />
          </>
        )}

        {error === "network" && (
          <p role="alert" className="text-center text-sm text-destructive">
            {t("games.guessWord.error")}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
