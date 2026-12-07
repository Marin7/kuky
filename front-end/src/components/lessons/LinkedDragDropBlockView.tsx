import { TranslatedExplanation, TranslatedText } from "./TranslatedText";
import {
  explanationTranslationsFor,
  type Translations,
} from "@/lib/translations";
import { useTranslation } from "react-i18next";
import {
  linkedDragDropChecker,
  type LinkedDragDropPublicContent,
} from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { GroupBlockFrame } from "./GroupBlockView";
import { useLinkedActivity } from "./LinkedDragDropContext";
import { useReportActivityDone } from "./PageCompletionContext";

/**
 * A linked drag-and-drop activity (spec 075): its instruction, **Comprobar** and the feedback with the
 * explanation. The draggable buttons and the drop targets are ordinary blocks placed anywhere on the
 * page and wired through the page-level LinkedDragDropProvider. Comprobar is enabled once every
 * target is filled; the server decides. A wrong arrangement can be changed and re-checked; the right
 * one locks the activity. Nothing is stored: a reload resets it.
 */
export function LinkedDragDropBlockView({
  activityId,
  content,
  translations,
}: {
  activityId: string;
  content: LinkedDragDropPublicContent;
  /** Spec 082: prompt (and, in the builder, explanation) translations. */
  translations?: Translations | null;
}) {
  const { t } = useTranslation();
  const activity = useLinkedActivity(
    activityId,
    content.targetIds ?? [],
    linkedDragDropChecker(activityId, content),
  );
  const status = activity?.status ?? { kind: "idle" as const };
  useReportActivityDone(activityId, status.kind === "correct");
  const failed = activity?.failed ?? false;
  const complete = activity?.complete ?? false;
  const locked = activity?.locked ?? false;

  const message = failed
    ? activity?.stale
      ? t("pagePublish.activityChanged")
      : t("pageBlocks.linkedDragDropCheckFailed")
    : status.kind === "correct"
      ? t("pageBlocks.linkedDragDropCorrect")
      : status.kind === "wrong"
        ? t("pageBlocks.linkedDragDropIncorrect")
        : status.kind === "checking"
          ? t("pageBlocks.linkedDragDropChecking")
          : "";
  const explanation =
    status.kind === "correct" ? status.explanation : undefined;

  return (
    <GroupBlockFrame className="my-6 space-y-3">
      {content.prompt && (
        <p className="font-medium">
          <TranslatedText
            translations={translations}
            field="prompt"
            original={content.prompt}
          />
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {t("pageBlocks.linkedDragDropHelp")}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button
          type="button"
          onClick={() => void activity?.runCheck()}
          disabled={!activity || !complete || locked}
        >
          {t("pageBlocks.linkedDragDropCheck")}
        </Button>
        {!complete && !locked && (
          <p className="text-sm text-muted-foreground">
            {t("pageBlocks.linkedDragDropFillAll")}
          </p>
        )}
      </div>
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
