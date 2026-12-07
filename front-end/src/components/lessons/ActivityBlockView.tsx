import { TranslatedExplanation, TranslatedText } from "./TranslatedText";
import {
  explanationTranslationsFor,
  type Translations,
} from "@/lib/translations";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import type {
  ActivityPublicContent,
  ButtonBlockContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { useActivity } from "./ActivityContext";
import { GroupBlockFrame } from "./GroupBlockView";
import { useReportActivityDone } from "./PageCompletionContext";

interface Props {
  activityId: string;
  content: ActivityPublicContent;
  /** Spec 082: prompt (and, in the builder, explanation) translations. */
  translations?: Translations | null;
  /**
   * Builder preview only: the linked buttons drawn inside the frame so the teacher can try the
   * activity. On the public page the answer buttons sit elsewhere (see LinkedButton).
   */
  answers?: { id: string; content: ButtonBlockContent }[];
}

/**
 * A lesson page activity: its prompt plus the feedback and explanation (spec 074). The answer
 * buttons are ordinary blocks placed anywhere on the page; each click is checked by the
 * ActivityProvider (the server on the public page, a local comparison in the builder). A wrong
 * answer can be retried; the right one locks the answers. Nothing is stored: a reload resets it.
 */
export function ActivityBlockView({
  activityId,
  content,
  translations,
  answers,
}: Props) {
  const { t } = useTranslation();
  const promptId = useId();
  const activity = useActivity(activityId);
  const status = activity?.status ?? { kind: "idle" as const };
  useReportActivityDone(activityId, status.kind === "correct");
  const failed = activity?.failed ?? false;

  const message = failed
    ? activity?.stale
      ? t("pagePublish.activityChanged")
      : t("pageBlocks.activityCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.activityCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.activityIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.activityChecking")
          : "";
  const explanation =
    status.kind === "correct" ? status.explanation : undefined;
  const hasFeedback = message !== "" || Boolean(explanation);

  // Nothing to show: no prompt, no answers drawn here and no feedback yet.
  if (!content.prompt && !answers && !hasFeedback) {
    return <div aria-live="polite" className="min-h-0" />;
  }

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {content.prompt && (
        <p id={promptId} className="font-medium">
          <TranslatedText
            translations={translations}
            field="prompt"
            original={content.prompt}
          />
        </p>
      )}
      {answers && (
        <div
          role="group"
          aria-labelledby={content.prompt ? promptId : undefined}
          className="flex flex-wrap justify-center gap-3"
        >
          {answers.map((answer) => (
            <ButtonBlockView
              key={answer.id}
              bare
              content={answer.content}
              disabled={activity?.locked}
              state={
                (status.kind === "correct" || status.kind === "wrong") &&
                status.id === answer.id
                  ? status.kind
                  : null
              }
              onClick={() => void activity?.choose(answer.id)}
            />
          ))}
        </div>
      )}
      <div aria-live="polite" className="min-h-5 text-center text-sm">
        {message !== "" && (
          <p
            className={cn(
              "font-medium",
              failed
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
