import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { SORT_MAX_ITEMS, SORT_MIN_ITEMS } from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  /** Labels of the linked items that still exist, in correct order. */
  items: string[];
  /** What is missing before learners can see it (same rule as the server). */
  missing: ("items" | "distinct")[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a sort activity (spec 086): its instruction, the items in correct order,
 * what is still missing before learners can see it, and a try-it preview. The items themselves are
 * blocks elsewhere on the page.
 */
export function SortBlockCard({
  prompt,
  explanation,
  items,
  missing,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const hints = missing.map((m) =>
    m === "items"
      ? t("pageBlocks.sortMissingItems", { min: SORT_MIN_ITEMS })
      : t("pageBlocks.sortMissingDistinct"),
  );
  const noLabel = t("pageBlocks.linkedDragDropNoLabel");
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.sortLabel", {
          count: items.length,
          max: SORT_MAX_ITEMS,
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
            {t("pageBlocks.sortHidden")} {hints.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.sortReady")}
        </p>
      )}
      {items.length > 0 && (
        <ol className="flex flex-wrap gap-2">
          {items.map((label, i) => (
            <li
              key={i}
              className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-sm"
            >
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1 text-xs font-semibold">
                {i + 1}
              </span>
              {label.trim() !== "" ? label : noLabel}
            </li>
          ))}
        </ol>
      )}
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.sortTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
