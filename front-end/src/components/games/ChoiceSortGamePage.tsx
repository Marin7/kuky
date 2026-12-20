import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ChoiceSortBoard } from "@/components/games/ChoiceSortBoard";
import { ChoiceSortResult } from "@/components/games/ChoiceSortResult";
import { ChoiceSortStart } from "@/components/games/ChoiceSortStart";
import type { NextAction } from "@/components/games/RoundResult";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SORT_KINDS,
  getChoiceSortSets,
  type ChoiceSortListItem,
  type SortKind,
} from "@/lib/choiceSort";
import { useChoiceSortRound } from "@/lib/useChoiceSortRound";
import { useRecordGameCompletion } from "@/lib/useGuestGameProgress";

/** The round page of a two-box sorting game (specs 093, 094). */
export function ChoiceSortGamePage({
  kind,
  setId,
}: {
  kind: SortKind;
  setId: string;
}) {
  const { t } = useTranslation();
  const { routeSlug } = SORT_KINDS[kind];
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to={`/juegos/${routeSlug}`}
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.choiceSort.backToList")}
      </Link>
      {/* Keyed by kind and set: another set always starts from its start screen. */}
      <Game key={`${kind}/${setId}`} kind={kind} setId={setId} />
    </div>
  );
}

function useNextAction(kind: SortKind, setId: string): NextAction | undefined {
  const { routeSlug } = SORT_KINDS[kind];
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sets, setSets] = useState<ChoiceSortListItem[] | null>(null);

  useEffect(() => {
    getChoiceSortSets(kind)
      .then(setSets)
      .catch(() => setSets(null));
  }, [kind]);

  return useMemo<NextAction | undefined>(() => {
    if (!sets) return undefined;
    const index = sets.findIndex((s) => s.id === setId);
    const next = index >= 0 ? sets[index + 1] : undefined;
    return next
      ? {
          label: t("games.choiceSort.next"),
          onClick: () =>
            navigate({
              to: `/juegos/${routeSlug}/$setId`,
              params: { setId: next.id },
            }),
        }
      : {
          label: t("games.choiceSort.backToList"),
          onClick: () => navigate({ to: `/juegos/${routeSlug}` }),
        };
  }, [sets, setId, routeSlug, navigate, t]);
}

function MessageCard({ children }: { children: ReactNode }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
        {children}
      </CardContent>
    </Card>
  );
}

function Game({ kind, setId }: { kind: SortKind; setId: string }) {
  const { routeSlug } = SORT_KINDS[kind];
  const { t } = useTranslation();
  const round = useChoiceSortRound(kind, setId);
  const next = useNextAction(kind, setId);
  // Sorting every item completes the set. A "Repasar fallos" round counts too: it holds everything
  // the time ran out on, so finishing it means the whole set was sorted.
  useRecordGameCompletion(
    setId,
    round.phase === "FINISHED" &&
      round.right + round.wrong === round.order.length,
  );

  if (round.error === "gone") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.choiceSort.gone")}</p>
        <Button asChild variant="outline">
          <Link to={`/juegos/${routeSlug}`}>
            {t("games.choiceSort.backToList")}
          </Link>
        </Button>
      </MessageCard>
    );
  }
  if (round.error === "changed") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.choiceSort.changed")}</p>
        <Button type="button" onClick={round.reload} className="gap-2">
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.choiceSort.playAgain")}
        </Button>
      </MessageCard>
    );
  }
  if (!round.start) {
    if (round.error === "network") {
      return (
        <MessageCard>
          <p className="text-destructive">{t("games.choiceSort.loadError")}</p>
          <Button type="button" variant="outline" onClick={round.reload}>
            {t("games.choiceSort.retry")}
          </Button>
        </MessageCard>
      );
    }
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col items-center gap-5 p-6">
          <span className="sr-only">{t("games.choiceSort.loading")}</span>
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-24 w-48 rounded-2xl" />
          <div className="flex w-full gap-4">
            <Skeleton className="h-32 flex-1 rounded-2xl" />
            <Skeleton className="h-32 flex-1 rounded-2xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <p className="sr-only" aria-live="polite">
          {round.announcement}
        </p>
        {round.phase === "START" && (
          <ChoiceSortStart
            start={round.start}
            itemCount={round.roundIds.length}
            review={round.roundIds.length < round.start.items.length}
            minutes={round.minutes}
            onMinutes={round.setMinutes}
            onStart={round.begin}
          />
        )}
        {round.phase === "PLAYING" && (
          <ChoiceSortBoard
            kind={kind}
            current={round.current}
            mistake={round.mistake}
            flash={round.flash}
            canSort={round.canSort}
            error={round.error === "network"}
            right={round.right}
            wrong={round.wrong}
            left={round.left}
            secondsLeft={round.secondsLeft}
            onSort={round.sort}
            onContinue={round.continueAfterMistake}
          />
        )}
        {round.phase === "ENDING" && (
          <div
            className="flex flex-col items-center gap-4 py-10 text-center"
            aria-busy={!round.revealFailed}
          >
            {round.revealFailed ? (
              <>
                <p className="text-destructive">
                  {t("games.choiceSort.networkError")}
                </p>
                <Button type="button" onClick={round.retryReveal}>
                  {t("games.choiceSort.retry")}
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground">
                {t("games.choiceSort.checking")}
              </p>
            )}
          </div>
        )}
        {round.phase === "FINISHED" && round.revealed && (
          <ChoiceSortResult
            kind={kind}
            roundIds={round.order}
            cards={round.cards}
            results={round.results}
            revealed={round.revealed}
            usedSeconds={round.usedSeconds}
            timedOut={round.timedOut}
            missedCount={round.missedIds.length}
            onPlayAgain={round.playAgain}
            onReview={round.reviewMistakes}
            next={next}
          />
        )}
      </CardContent>
    </Card>
  );
}
