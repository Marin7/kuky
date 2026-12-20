import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LetterWheelBoard } from "@/components/games/LetterWheelBoard";
import { LetterWheelStart } from "@/components/games/LetterWheelStart";
import type { NextAction } from "@/components/games/RoundResult";
import { WheelResult } from "@/components/games/WheelResult";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getLetterWheels, type LetterWheelListItem } from "@/lib/letterWheel";
import { seo } from "@/lib/seo";
import { useRecordGameCompletion } from "@/lib/useGuestGameProgress";
import { useLetterWheelGame } from "@/lib/useLetterWheelGame";

// The trailing `_` in the file name keeps this page from nesting inside the list page.
export const Route = createFileRoute("/juegos_/rueda-de-letras_/$wheelId")({
  head: () => ({
    meta: [
      ...seo({
        title: "La rueda de letras — Destino: Español",
        path: "/juegos/rueda-de-letras",
      }),
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LetterWheelPlayPage,
});

function LetterWheelPlayPage() {
  const { t } = useTranslation();
  const { wheelId } = Route.useParams();
  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/juegos/rueda-de-letras"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        {t("games.letterWheel.backToList")}
      </Link>
      {/* Keyed by wheel: another wheel always starts from its start screen. */}
      <WheelGame key={wheelId} wheelId={wheelId} />
    </div>
  );
}

function useNextAction(wheelId: string): NextAction | undefined {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [wheels, setWheels] = useState<LetterWheelListItem[] | null>(null);

  useEffect(() => {
    getLetterWheels()
      .then(setWheels)
      .catch(() => setWheels(null));
  }, []);

  return useMemo<NextAction | undefined>(() => {
    if (!wheels) return undefined;
    const index = wheels.findIndex((w) => w.id === wheelId);
    const next = index >= 0 ? wheels[index + 1] : undefined;
    return next
      ? {
          label: t("games.letterWheel.next"),
          onClick: () =>
            navigate({
              to: "/juegos/rueda-de-letras/$wheelId",
              params: { wheelId: next.id },
            }),
        }
      : {
          label: t("games.letterWheel.backToList"),
          onClick: () => navigate({ to: "/juegos/rueda-de-letras" }),
        };
  }, [wheels, wheelId, navigate, t]);
}

function WheelGame({ wheelId }: { wheelId: string }) {
  const { t } = useTranslation();
  const game = useLetterWheelGame(wheelId);
  const next = useNextAction(wheelId);
  // Answering every letter completes the wheel; ending early (Terminar, time up) does not.
  useRecordGameCompletion(
    wheelId,
    game.phase === "FINISHED" &&
      !!game.state &&
      game.state.right + game.state.wrong === game.state.letters.length,
  );

  if (game.error === "gone") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-lg">{t("games.letterWheel.gone")}</p>
          <Button asChild variant="outline">
            <Link to="/juegos/rueda-de-letras">
              {t("games.letterWheel.backToList")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (game.error === "changed") {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
          <p className="text-lg">{t("games.letterWheel.changed")}</p>
          <Button type="button" onClick={game.restart} className="gap-2">
            <RotateCcw aria-hidden className="h-4 w-4" />
            {t("games.letterWheel.playAgain")}
          </Button>
        </CardContent>
      </Card>
    );
  }
  if (!game.start || !game.state) {
    if (game.error === "network") {
      return (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
            <p className="text-destructive">
              {t("games.letterWheel.loadError")}
            </p>
            <Button type="button" variant="outline" onClick={game.restart}>
              {t("games.letterWheel.playAgain")}
            </Button>
          </CardContent>
        </Card>
      );
    }
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col items-center gap-5 p-6">
          <span className="sr-only">{t("games.letterWheel.loading")}</span>
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="aspect-square w-[min(100%,26rem)] rounded-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-4 sm:p-6">
        <p className="sr-only" aria-live="polite">
          {game.announcement}
        </p>
        {game.phase === "START" && (
          <LetterWheelStart start={game.start} onStart={game.begin} />
        )}
        {game.phase === "PLAYING" && (
          <>
            <LetterWheelBoard
              start={game.start}
              state={game.state}
              states={game.states}
              active={game.active}
              reveal={game.reveal}
              busy={game.busy}
              blocked={game.error !== null && game.error !== "network"}
              secondsLeft={game.secondsLeft}
              onAnswer={game.answer}
              onPass={game.pass}
              onContinue={game.continueAfterReveal}
              onFinish={() => game.finish(false)}
            />
            {game.error === "network" && (
              <p
                role="alert"
                className="mt-3 text-center text-sm text-destructive"
              >
                {t("games.letterWheel.error")}
              </p>
            )}
          </>
        )}
        {game.phase === "FINISHED" && (
          <WheelResult
            state={game.state}
            timeLeftSeconds={game.timeLeftAtEnd}
            timedOut={game.timedOut}
            onPlayAgain={game.restart}
            next={next}
          />
        )}
      </CardContent>
    </Card>
  );
}
