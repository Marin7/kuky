import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { MATCHING_MAX_ITEMS, MATCHING_MIN_LEFT } from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  /** Labels of the linked left items that still exist, with the label of their pair (null = none). */
  pairs: { left: string; right: string | null }[];
  /** Labels of the linked right items that no left item points to (distractors). */
  distractors: string[];
  rightCount: number;
  /** What is missing before visitors can see it (same rule as the server). */
  missing: ("left" | "pairs")[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a matching activity (spec 077): its instruction, the pairs, what is still
 * missing before visitors can see it, and a try-it preview. The items themselves live elsewhere on
 * the page.
 */
export function MatchingBlockCard({
  prompt,
  explanation,
  pairs,
  distractors,
  rightCount,
  missing,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const hints = missing.map((m) =>
    m === "left"
      ? t("pageBlocks.matchingMissingLeft", { min: MATCHING_MIN_LEFT })
      : t("pageBlocks.matchingMissingPairs"),
  );
  const noLabel = t("pageBlocks.linkedDragDropNoLabel");
  const name = (label: string) => (label.trim() !== "" ? label : noLabel);
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.matchingLabel", {
          left: pairs.length,
          right: rightCount,
          max: MATCHING_MAX_ITEMS,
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
            {t("pageBlocks.matchingHidden")} {hints.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.matchingReady")}
        </p>
      )}
      {pairs.length > 0 && (
        <ul className="space-y-1">
          {pairs.map((p, i) => (
            <li key={i} className="text-sm">
              <span className="rounded-md border bg-background px-2 py-1">
                {name(p.left)}
              </span>{" "}
              <span aria-hidden="true">→</span>{" "}
              {p.right === null ? (
                <span className="text-muted-foreground">
                  {t("pageBlocks.matchingNoPair")}
                </span>
              ) : (
                <span className="rounded-md border border-dashed bg-background px-2 py-1">
                  {name(p.right)}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {distractors.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("pageBlocks.matchingDistractors")}:{" "}
          {distractors.map(name).join(", ")}
        </p>
      )}
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.matchingTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
