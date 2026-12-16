import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GenderSortBoard } from "@/components/games/GenderSortBoard";
import { GenderSortResult } from "@/components/games/GenderSortResult";
import { GenderSortStart } from "@/components/games/GenderSortStart";
import {
  GamesSignInGate,
  GamesSignInInvitation,
} from "@/components/games/GamesSignInGate";
import type { NextAction } from "@/components/games/RoundResult";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getGenderSortSets, type GenderSortListItem } from "@/lib/genderSort";
import { seo } from "@/lib/seo";
import { useGenderSortRound } from "@/lib/useGenderSortRound";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/el-o-la_/$setId")({
  head: () => ({
    meta: [
      ...seo({
        title: "¿El o la? — Destino: Español",
        path: "/juegos/el-o-la",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GenderSortPlayPage,
});

function GenderSortPlayPage() {
  const { t } = useTranslation();
  const { setId } = Route.useParams();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/juegos/el-o-la"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.genderSort.backToList")}
      </Link>
      <GamesSignInGate>
        {/* Keyed by set: another set always starts from its start screen. */}
        <GenderSortGame key={setId} setId={setId} />
      </GamesSignInGate>
    </div>
  );
}

function useNextAction(setId: string): NextAction | undefined {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [sets, setSets] = useState<GenderSortListItem[] | null>(null);

  useEffect(() => {
    getGenderSortSets()
      .then(setSets)
      .catch(() => setSets(null));
  }, []);

  return useMemo<NextAction | undefined>(() => {
    if (!sets) return undefined;
    const index = sets.findIndex((s) => s.id === setId);
    const next = index >= 0 ? sets[index + 1] : undefined;
    return next
      ? {
          label: t("games.genderSort.next"),
          onClick: () =>
            navigate({
              to: "/juegos/el-o-la/$setId",
              params: { setId: next.id },
            }),
        }
      : {
          label: t("games.genderSort.backToList"),
          onClick: () => navigate({ to: "/juegos/el-o-la" }),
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

function GenderSortGame({ setId }: { setId: string }) {
  const { t } = useTranslation();
  const round = useGenderSortRound(setId);
  const next = useNextAction(setId);

  if (round.error === "signedOut") return <GamesSignInInvitation />;
  if (round.error === "gone") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.genderSort.gone")}</p>
        <Button asChild variant="outline">
          <Link to="/juegos/el-o-la">{t("games.genderSort.backToList")}</Link>
        </Button>
      </MessageCard>
    );
  }
  if (round.error === "changed") {
    return (
      <MessageCard>
        <p className="text-lg">{t("games.genderSort.changed")}</p>
        <Button type="button" onClick={round.reload} className="gap-2">
          <RotateCcw aria-hidden className="h-4 w-4" />
          {t("games.genderSort.playAgain")}
        </Button>
      </MessageCard>
    );
  }
  if (!round.start) {
    if (round.error === "network") {
      return (
        <MessageCard>
          <p className="text-destructive">{t("games.genderSort.loadError")}</p>
          <Button type="button" variant="outline" onClick={round.reload}>
            {t("games.genderSort.retry")}
          </Button>
        </MessageCard>
      );
    }
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col items-center gap-5 p-6">
          <span className="sr-only">{t("games.genderSort.loading")}</span>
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
          <GenderSortStart
            start={round.start}
            wordCount={round.roundIds.length}
            review={round.roundIds.length < round.start.words.length}
            minutes={round.minutes}
            onMinutes={round.setMinutes}
            onStart={round.begin}
          />
        )}
        {round.phase === "PLAYING" && (
          <GenderSortBoard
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
                  {t("games.genderSort.networkError")}
                </p>
                <Button type="button" onClick={round.retryReveal}>
                  {t("games.genderSort.retry")}
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground">
                {t("games.genderSort.checking")}
              </p>
            )}
          </div>
        )}
        {round.phase === "FINISHED" && round.revealed && (
          <GenderSortResult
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
