import { Flag } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type {
  LetterWheelStart,
  LetterState,
  WheelState,
} from "@/lib/letterWheel";
import type { AnswerResult, WordReveal } from "@/lib/useLetterWheelGame";
import { LetterRing } from "./LetterRing";
import { WheelAnswerForm } from "./WheelAnswerForm";
import { WheelClue } from "./WheelClue";
import { WheelScore } from "./WheelScore";
import { WheelTimer } from "./WheelTimer";

interface Props {
  start: LetterWheelStart;
  state: WheelState;
  states: Readonly<Record<string, LetterState>>;
  active: string | null;
  reveal: WordReveal | null;
  busy: boolean;
  blocked: boolean;
  secondsLeft: number | null;
  onAnswer: (text: string) => AnswerResult;
  onPass: () => void;
  onContinue: () => void;
  onFinish: () => void;
}

/** A game in progress: the ring with the current clue, the answer box, score, timer, Terminar. */
export function LetterWheelBoard({
  start,
  state,
  states,
  active,
  reveal,
  busy,
  blocked,
  secondsLeft,
  onAnswer,
  onPass,
  onContinue,
  onFinish,
}: Props) {
  const { t } = useTranslation();
  const shown = reveal?.letter ?? active;
  const clue = start.letters.find((l) => l.letter === shown);
  const order = start.letters.map((l) => l.letter);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-xl font-semibold sm:text-2xl">
          {t("games.letterWheel.wheelN", { n: start.number })}
          {start.topic && (
            <span className="text-muted-foreground"> · {start.topic}</span>
          )}
        </h1>
        <div className="flex items-center gap-2">
          {secondsLeft !== null && <WheelTimer secondsLeft={secondsLeft} />}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5"
              >
                <Flag aria-hidden className="h-4 w-4" />
                {t("games.letterWheel.finish")}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {t("games.letterWheel.finishConfirm.title")}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t("games.letterWheel.finishConfirm.body")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>
                  {t("games.letterWheel.finishConfirm.cancel")}
                </AlertDialogCancel>
                <AlertDialogAction onClick={onFinish}>
                  {t("games.letterWheel.finishConfirm.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <LetterRing
        letters={order}
        states={states}
        active={reveal ? null : active}
      >
        {clue && (
          <div className="hidden h-full w-full items-center sm:flex">
            <WheelClue
              clue={clue}
              revealedWord={reveal?.word}
              close={reveal?.close}
              variant="center"
            />
          </div>
        )}
      </LetterRing>

      {clue && (
        <div className="sm:hidden">
          <WheelClue
            clue={clue}
            revealedWord={reveal?.word}
            close={reveal?.close}
          />
        </div>
      )}

      <WheelAnswerForm
        onAnswer={onAnswer}
        onPass={onPass}
        onContinue={onContinue}
        revealing={!!reveal}
        busy={busy}
        disabled={blocked || !active}
      />

      <WheelScore
        right={state.right}
        wrong={state.wrong}
        pending={state.pending}
      />
    </div>
  );
}
