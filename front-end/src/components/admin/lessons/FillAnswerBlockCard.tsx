import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { FILL_ANSWER_MAX_ANSWERS } from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  /** The linked text box's label, or `null` when none is linked (or it no longer exists). */
  inputLabel: string | null;
  answers: string[];
  explanation: string;
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live, clickable preview, shown once the activity has an accepted answer. */
  preview?: ReactNode;
}

/**
 * The builder's view of a fill-in activity: its question, accepted answers and explanation,
 * whether visitors can see it yet, and a try-it preview.
 */
export function FillAnswerBlockCard({
  prompt,
  inputLabel,
  answers,
  explanation,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const playable = answers.length > 0 && inputLabel !== null;
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.fillAnswerLabel", {
          count: answers.length,
          max: FILL_ANSWER_MAX_ANSWERS,
        })}
      </p>
      {details ?? (
        <div className="space-y-1">
          {prompt !== "" && <p className="font-medium">{prompt}</p>}
          <p className="text-sm text-muted-foreground">
            {t("pageBlocks.fillAnswerInputShort")}:{" "}
            {inputLabel === null
              ? t("pageBlocks.fillAnswerInputNone")
              : inputLabel.trim() !== ""
                ? inputLabel
                : t("pageBlocks.linkedDragDropNoLabel")}
          </p>
          {answers.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.fillAnswerAccepted")}: {answers.join(" · ")}
            </p>
          )}
          {explanation && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.activityExplanationShort")}: {explanation}
            </p>
          )}
        </div>
      )}
      {playable ? (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.activityReady")}
        </p>
      ) : (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {t("pageBlocks.activityHidden")}{" "}
            {answers.length === 0 && t("pageBlocks.fillAnswerNeedAnswer")}{" "}
            {inputLabel === null && t("pageBlocks.fillAnswerNeedInput")}
          </span>
        </p>
      )}
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.activityTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
