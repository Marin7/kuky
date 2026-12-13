import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { ACTIVITY_MAX_ANSWERS, ACTIVITY_MIN_ANSWERS } from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  answerCount: number;
  hasCorrect: boolean;
  /** The question/explanation editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** The linked answers (labels or image thumbnails), read-only. */
  children: ReactNode;
  /** A live, clickable preview, shown once the activity is complete. */
  preview?: ReactNode;
}

/**
 * The builder's view of an activity: a framed block with its question, the buttons or images (spec 088) linked as its
 * answers (spec 074; the answers themselves live elsewhere on the page), what is still missing
 * before students can see it, and a try-it preview.
 */
export function ActivityBlockCard({
  prompt,
  explanation,
  answerCount,
  hasCorrect,
  details,
  children,
  preview,
}: Props) {
  const { t } = useTranslation();
  const missing: string[] = [];
  if (answerCount < ACTIVITY_MIN_ANSWERS) {
    missing.push(
      t("pageBlocks.activityNeedAnswers", { min: ACTIVITY_MIN_ANSWERS }),
    );
  }
  if (!hasCorrect) missing.push(t("pageBlocks.activityNeedCorrect"));
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.activityLabel", {
          count: answerCount,
          max: ACTIVITY_MAX_ANSWERS,
        })}
      </p>
      {details ?? (
        <div className="space-y-1">
          {prompt && <p className="font-medium">{prompt}</p>}
          {explanation && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.activityExplanationShort")}: {explanation}
            </p>
          )}
        </div>
      )}
      {missing.length > 0 ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {t("pageBlocks.activityHidden")} {missing.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.activityReady")}
        </p>
      )}
      <div className="space-y-2">{children}</div>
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
