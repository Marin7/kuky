import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { FIND_ERRORS_MAX_ITEMS, FIND_ERRORS_MIN_ITEMS } from "@/lib/pageBlocks";
import type { FindErrorsProblem } from "@/lib/findErrorsActivity";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";
import { cn } from "@/lib/utils";

interface Props {
  prompt: string;
  explanation: string;
  /** The linked items that still exist, in teacher order. */
  items: { label: string; wrong: boolean; correction: string }[];
  /** What is missing before learners can see it (same rule as the server). */
  problems: FindErrorsProblem[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a find-the-errors activity (spec 089): its instruction, the items marked error or
 * correct (with corrections), what is still missing before learners can see it, and a try-it preview. The
 * items themselves are blocks elsewhere on the page.
 */
export function FindErrorsBlockCard({
  prompt,
  explanation,
  items,
  problems,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const hints = problems.map((p) =>
    p === "FEW_ITEMS"
      ? t("pageBlocks.findErrorsMissingItems", { min: FIND_ERRORS_MIN_ITEMS })
      : p === "NO_ERROR"
        ? t("pageBlocks.findErrorsMissingError")
        : t("pageBlocks.findErrorsMissingCorrect"),
  );
  const noLabel = t("pageBlocks.linkedDragDropNoLabel");
  const errors = items.filter((i) => i.wrong).length;
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.findErrorsLabel", {
          count: items.length,
          max: FIND_ERRORS_MAX_ITEMS,
          errors,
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
      {hints.length > 0 ? (
        <p
          role="status"
          className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {t("pageBlocks.findErrorsHidden")} {hints.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.findErrorsReady")}
        </p>
      )}
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {items.map((item, i) => (
            <li
              key={i}
              className={cn(
                "flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-sm",
                item.wrong && "border-red-300 dark:border-red-800",
              )}
            >
              {item.label.trim() !== "" ? item.label : noLabel}
              {item.wrong && (
                <span className="rounded bg-red-100 px-1 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
                  {t("pageBlocks.findErrorsErrorTag")}
                  {item.correction && ` → ${item.correction}`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.findErrorsTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
