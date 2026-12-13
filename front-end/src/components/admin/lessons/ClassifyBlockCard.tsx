import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  CLASSIFY_MAX_ITEMS,
  CLASSIFY_MIN_CATEGORIES,
  CLASSIFY_MIN_ITEMS,
} from "@/lib/pageBlocks";
import type { ClassifyProblem } from "@/lib/classifyActivity";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  /** The existing categories in display order, each with the labels of its items. */
  categories: { id: string; name: string; items: string[] }[];
  /** Labels of the existing items that have no category yet. */
  unassigned: string[];
  itemCount: number;
  /** What keeps learners from seeing it (same rule as the server). */
  problems: ClassifyProblem[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a classify activity (spec 087): its instruction, each category with its items,
 * the items without a category, what is still missing before learners can see it, and a try-it preview.
 * The categories and items themselves are blocks elsewhere on the page.
 */
export function ClassifyBlockCard({
  prompt,
  explanation,
  categories,
  unassigned,
  itemCount,
  problems,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const hints = problems.map((p) => {
    switch (p) {
      case "FEW_CATEGORIES":
        return t("pageBlocks.classifyMissingCategories", {
          min: CLASSIFY_MIN_CATEGORIES,
        });
      case "FEW_ITEMS":
        return t("pageBlocks.classifyMissingItems", {
          min: CLASSIFY_MIN_ITEMS,
        });
      case "UNASSIGNED_ITEM":
        return t("pageBlocks.classifyMissingAssignment");
      case "EMPTY_CATEGORY":
        return t("pageBlocks.classifyMissingEmptyCategory");
      case "ITEM_IN_CATEGORY":
        return t("pageBlocks.classifyMissingItemInCategory");
      case "IDENTICAL_ACROSS_CATEGORIES":
        return t("pageBlocks.classifyMissingIdentical");
    }
  });
  const noLabel = t("pageBlocks.linkedDragDropNoLabel");
  const chip = (label: string, i: number) => (
    <li key={i} className="rounded-md border bg-background px-2 py-0.5 text-sm">
      {label.trim() !== "" ? label : noLabel}
    </li>
  );
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.classifyLabel", {
          count: itemCount,
          max: CLASSIFY_MAX_ITEMS,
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
            {t("pageBlocks.classifyHidden")} {hints.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.classifyReady")}
        </p>
      )}
      {categories.length > 0 && (
        <div className="space-y-2">
          {categories.map((c, i) => (
            <div key={c.id} className="space-y-1">
              <p className="text-sm font-medium">{`${i + 1}. ${c.name}`}</p>
              {c.items.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">{c.items.map(chip)}</ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("pageBlocks.classifyCategoryEmpty")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      {unassigned.length > 0 && (
        <div className="space-y-1">
          <p className="text-sm font-medium">
            {t("pageBlocks.classifyNoCategory")}
          </p>
          <ul className="flex flex-wrap gap-1.5">{unassigned.map(chip)}</ul>
        </div>
      )}
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.classifyTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
