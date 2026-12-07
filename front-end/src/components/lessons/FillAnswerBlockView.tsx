import { TranslatedExplanation, TranslatedText } from "./TranslatedText";
import {
  explanationTranslationsFor,
  type Translations,
} from "@/lib/translations";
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
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: FillAnswerPublicContent;
  /** Spec 082: prompt (and, in the builder, explanation) translations. */
  translations?: Translations | null;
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
  translations,
  check,
  reveal,
}: Props) {
  const { t } = useTranslation();
  const fill = useFillAnswer(activityId);
  useReportActivityDone(activityId, fill?.done ?? false);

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

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {prompt !== "" && (
        <p className="font-medium">
          <TranslatedText
            translations={translations}
            field="prompt"
            original={prompt}
          />
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          disabled={done || busy}
          onClick={() => void fill.submit()}
        >
          {t("pageBlocks.fillAnswerCheck")}
        </Button>
        {!done && wrongTries >= FILL_ANSWER_WRONG_TRIES_TO_REVEAL && (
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
      <div aria-live="polite" className="min-h-5 text-center text-sm">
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
          <p className="mt-1 text-muted-foreground">
            <TranslatedExplanation
              translations={explanationTranslationsFor(
                "explanationTranslations" in status
                  ? status.explanationTranslations
                  : undefined,
                translations,
              )}
              original={explanation}
            />
          </p>
        )}
      </div>
    </GroupBlockFrame>
  );
}
