import { TranslatedExplanation, TranslatedText } from "./TranslatedText";
import {
  explanationTranslationsFor,
  type Translations,
} from "@/lib/translations";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import type {
  MultiBlankPublicContent,
  MultiBlankResult,
} from "@/lib/pageBlocks";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useMultiBlank } from "./MultiBlankContext";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: MultiBlankPublicContent;
  /** Spec 082: prompt (and, in the builder, explanation) translations. */
  translations?: Translations | null;
  /** The server on the public page, a local compare in the builder preview. */
  check: (answers: string[]) => Promise<MultiBlankResult>;
}

/**
 * A multi-blank activity block: the optional instruction, a Comprobar button, the feedback and the
 * explanation. The blanks themselves are separate text box blocks linked to this activity
 * (`LinkedBlankBox`); what they hold lives in the page-level MultiBlankProvider. `check` asks the
 * server on the public page (a local compare in the builder). Nothing is stored.
 */
export function MultiBlankBlockView({
  activityId,
  content,
  translations,
  check,
}: Props) {
  const { t } = useTranslation();
  const blank = useMultiBlank(activityId);
  useReportActivityDone(activityId, blank?.status.kind === "correct");
  const blankIds =
    content.blankIds ?? content.blanks?.map((b) => b.inputId) ?? [];

  // The latest check (it closes over the block's content) is what the provider calls.
  useEffect(() => {
    blank?.register({ blankIds, check });
  });

  if (!blank) return null;
  const { status, hint, done, busy } = blank;
  const prompt = content.prompt.trim();
  const message =
    hint === "stale"
      ? t("pagePublish.activityChanged")
      : hint === "failed"
        ? t("pageBlocks.activityCheckFailed")
        : hint === "empty"
          ? t("pageBlocks.multiBlankEmpty")
          : status.kind === "correct"
            ? t("pageBlocks.activityCorrect")
            : status.kind === "wrong"
              ? t("pageBlocks.multiBlankIncorrect")
              : status.kind === "checking"
                ? t("pageBlocks.activityChecking")
                : "";
  const explanation =
    status.kind === "correct" ? status.explanation : undefined;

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
      <div className="flex justify-center">
        <Button
          type="button"
          disabled={done || busy}
          onClick={() => void blank.submit()}
        >
          {t("pageBlocks.fillAnswerCheck")}
        </Button>
      </div>
      <div aria-live="polite" className="min-h-5 text-center text-sm">
        {message !== "" && (
          <p
            className={
              hint !== null
                ? "font-medium text-destructive"
                : status.kind === "correct"
                  ? "font-medium text-green-700 dark:text-green-400"
                  : status.kind === "wrong"
                    ? "font-medium text-red-700 dark:text-red-400"
                    : "font-medium text-muted-foreground"
            }
          >
            {message}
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
