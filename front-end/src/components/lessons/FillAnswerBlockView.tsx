import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  FILL_ANSWER_WRONG_TRIES_TO_REVEAL,
  type ActivityAnswerResult,
  type FillAnswerPublicContent,
  type FillAnswerReveal,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useFillAnswer } from "./FillAnswerContext";
import { useMergedCheck } from "./PageCheckContext";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: FillAnswerPublicContent;
  check: (typed: string) => Promise<ActivityAnswerResult>;
  reveal: () => Promise<FillAnswerReveal>;
}

/**
 * A fill-in-the-answer activity block (spec 076): the optional question, a Comprobar button, the
 * feedback and, after FILL_ANSWER_WRONG_TRIES_TO_REVEAL wrong tries, "Mostrar respuesta". The box
 * visitors type in is a separate text box block linked to this activity (`LinkedAnswerBox`); its
 * text lives in the page-level FillAnswerProvider. `check` asks the server on the public page (a
 * local compare in the builder). Nothing is stored. Shared by the public page and the builder.
 */
export function FillAnswerBlockView({
  activityId,
  content,
  check,
  reveal,
}: Props) {
  const { t } = useTranslation();
  const fill = useFillAnswer(activityId);
  useReportActivityDone(activityId, fill?.done ?? false);
  const merged = useMergedCheck(
    activityId,
    {
      ready: (fill?.typed ?? "").trim() !== "",
      done: fill?.done ?? false,
      busy: fill?.busy ?? false,
    },
    () => fill?.submit(),
  );

  // The latest actions (they close over the block's content) are what the provider calls.
  useEffect(() => {
    fill?.register({ check, reveal });
  });

  if (!fill) return null;
  const { status, hint, wrongTries, done, busy } = fill;

  const message =
    hint === "stale"
      ? t("pagePublish.activityChanged")
      : hint === "failed"
        ? t("pageBlocks.activityCheckFailed")
        : hint === "empty"
          ? t("pageBlocks.fillAnswerEmpty")
          : status.kind === "correct"
            ? t("pageBlocks.activityCorrect")
            : status.kind === "wrong"
              ? t("pageBlocks.activityIncorrect")
              : status.kind === "checking"
                ? t("pageBlocks.activityChecking")
                : "";
  const explanation =
    status.kind === "correct" || status.kind === "revealed"
      ? status.explanation
      : undefined;
  const prompt = content.prompt.trim();

  const canReveal = !done && wrongTries >= FILL_ANSWER_WRONG_TRIES_TO_REVEAL;
  // With the page-level button and no question, nothing shows until the feedback: no empty frame.
  const bare =
    merged &&
    prompt === "" &&
    message === "" &&
    !explanation &&
    !canReveal &&
    status.kind !== "revealed";

  return (
    <GroupBlockFrame bare={bare} className="my-6 space-y-3">
      {prompt !== "" && <p className="font-medium">{prompt}</p>}
      {(!merged || canReveal) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!merged && (
            <Button
              type="button"
              disabled={done || busy}
              onClick={() => void fill.submit()}
            >
              {t("pageBlocks.fillAnswerCheck")}
            </Button>
          )}
          {canReveal && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void fill.showSolution()}
            >
              {t("pageBlocks.fillAnswerReveal")}
            </Button>
          )}
        </div>
      )}
      <div
        aria-live="polite"
        className={bare ? "text-center text-sm" : "min-h-5 text-center text-sm"}
      >
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
              hint !== null
                ? "text-destructive"
                : status.kind === "correct"
                  ? "text-green-700 dark:text-green-400"
                  : status.kind === "wrong"
                    ? "text-red-700 dark:text-red-400"
                    : "text-muted-foreground",
            )}
          >
            {message}
          </p>
        )}
        {status.kind === "revealed" && (
          <p className="font-medium">
            {t("pageBlocks.fillAnswerSolution", { answer: status.answer })}
          </p>
        )}
        {explanation && (
          <p className="mt-1 text-muted-foreground">{explanation}</p>
        )}
      </div>
    </GroupBlockFrame>
  );
}
