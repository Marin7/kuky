import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { OddOneOutBoard } from "@/components/games/OddOneOutBoard";
import { OddOneOutResult } from "@/components/games/OddOneOutResult";
import { OddOneOutStart } from "@/components/games/OddOneOutStart";
import type { NextAction } from "@/components/games/RoundResult";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getOddOneOutSets, type OddOneOutListItem } from "@/lib/oddOneOut";
import { useRecordGameCompletion } from "@/lib/useGuestGameProgress";
import { useOddOneOutRound } from "@/lib/useOddOneOutRound";

/** The round page of "El intruso" (spec 095). */
export function OddOneOutGamePage({ setId }: { setId: string }) {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/juegos/el-intruso"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.oddOneOut.backToList")}
      </Link>
      {/* Keyed by set: another set always starts from its start screen. */}
      <Game key={setId} setId={setId} />
    </div>
  );
}

function useNextAction(setId: string): NextAction | undefined {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sets, setSets] = useState<OddOneOutListItem[] | null>(null);

  useEffect(() => {
    getOddOneOutSets()
      .then(setSets)
      .catch(() => setSets(null));
  }, []);

  return useMemo<NextAction | undefined>(() => {
    if (!sets) return undefined;
    const index = sets.findIndex((s) => s.id === setId);
    const next = index >= 0 ? sets[index + 1] : undefined;
    return next
      ? {
          label: t("games.oddOneOut.next"),
          onClick: () =>
            navigate({
              to: "/juegos/el-intruso/$setId",
              params: { setId: next.id },
            }),
        }
      : {
          label: t("games.oddOneOut.backToList"),
          onClick: () => navigate({ to: "/juegos/el-intruso" }),
        };
  }, [sets, setId, navigate, t]);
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

function Game({ setId }: { setId: string }) {
  const { t } = useTranslation();
  const round = useOddOneOutRound(setId);
  const next = useNextAction(setId);
  // Answering every group completes the set. A "Repasar fallos" round counts too: it holds every
  // group the time ran out on, so finishing it means the whole set was answered.
  useRecordGameCompletion(
    setId,
    round.phase === "FINISHED" && round.right + round.wrong === round.total,
  );

  if (round.error === "gone") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.oddOneOut.gone")}</p>
        <Button asChild variant="outline">
          <Link to="/juegos/el-intruso">{t("games.oddOneOut.backToList")}</Link>
        </Button>
      </MessageCard>
    );
  }
  if (round.error === "changed") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.oddOneOut.changed")}</p>
        <Button type="button" onClick={round.reload} className="gap-2">
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.oddOneOut.playAgain")}
        </Button>
      </MessageCard>
    );
  }
  if (!round.start) {
    if (round.error === "network") {
      return (
        <MessageCard>
          <p className="text-destructive">{t("games.oddOneOut.loadError")}</p>
          <Button type="button" variant="outline" onClick={round.reload}>
            {t("games.oddOneOut.retry")}
          </Button>
        </MessageCard>
      );
    }
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col items-center gap-5 p-6">
          <span className="sr-only">{t("games.oddOneOut.loading")}</span>
          <Skeleton className="h-7 w-1/2" />
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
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
          <OddOneOutStart
            start={round.start}
            groupCount={round.roundIds.length}
            review={round.roundIds.length < round.start.groups.length}
            minutes={round.minutes}
            onMinutes={round.setMinutes}
            onStart={round.begin}
          />
        )}
        {round.phase === "PLAYING" && round.current && (
          <OddOneOutBoard
            group={round.current}
            itemIds={round.itemIds}
            index={round.index}
            total={round.total}
            right={round.right}
            wrong={round.wrong}
            secondsLeft={round.secondsLeft}
            canPick={round.canPick}
            pending={round.pending}
            feedback={round.feedback}
            error={round.error === "network"}
            onPick={round.pick}
            onContinue={round.continueRound}
          />
        )}
        {round.phase === "FINISHED" && (
          <OddOneOutResult
            rows={round.rows}
            usedSeconds={round.usedSeconds}
            timedOut={round.timedOut}
            missedCount={round.missedCount}
            onPlayAgain={round.playAgain}
            onReview={round.reviewMistakes}
            next={next}
          />
        )}
      </CardContent>
    </Card>
  );
}
