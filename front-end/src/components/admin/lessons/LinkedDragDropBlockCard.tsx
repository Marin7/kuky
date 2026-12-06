import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  LINKED_DRAG_DROP_MAX_ITEMS,
  LINKED_DRAG_DROP_MAX_TARGETS,
  LINKED_DRAG_DROP_MIN_ITEMS,
} from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  /** Labels of the linked items and targets that still exist, in order. */
  itemLabels: string[];
  targetLabels: string[];
  /** What is missing before visitors can see it (same rule as the server). */
  missing: ("items" | "targets" | "accepted")[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live, draggable preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a linked drag-and-drop activity (spec 075): its instruction, the buttons and
 * text boxes linked to it (they live elsewhere on the page), what is still missing before visitors
 * can see it, and a try-it preview.
 */
export function LinkedDragDropBlockCard({
  prompt,
  explanation,
  itemLabels,
  targetLabels,
  missing,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  const hints = missing.map((m) =>
    m === "items"
      ? t("pageBlocks.linkedDragDropMissingItems", {
          min: LINKED_DRAG_DROP_MIN_ITEMS,
        })
      : m === "targets"
        ? t("pageBlocks.linkedDragDropMissingTargets")
        : t("pageBlocks.linkedDragDropMissingAccepted"),
  );
  const noLabel = t("pageBlocks.linkedDragDropNoLabel");
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.linkedDragDropLabel")} ·{" "}
        {t("pageBlocks.linkedDragDropItemsTitle", {
          count: itemLabels.length,
          max: LINKED_DRAG_DROP_MAX_ITEMS,
        })}{" "}
        ·{" "}
        {t("pageBlocks.linkedDragDropTargetsTitle", {
          count: targetLabels.length,
          max: LINKED_DRAG_DROP_MAX_TARGETS,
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
            {t("pageBlocks.linkedDragDropHidden")} {hints.join(" · ")}
          </span>
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {t("pageBlocks.linkedDragDropReady")}
        </p>
      )}
      <div className="space-y-2">
        {itemLabels.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {itemLabels.map((label, i) => (
              <li
                key={i}
                className="rounded-md border bg-background px-2 py-1 text-sm"
              >
                {label.trim() !== "" ? label : noLabel}
              </li>
            ))}
          </ul>
        )}
        {targetLabels.length > 0 && (
          <ol className="flex flex-wrap gap-2">
            {targetLabels.map((label, i) => (
              <li
                key={i}
                className="rounded-md border border-dashed bg-background px-2 py-1 text-sm"
              >
                {i + 1}. {label.trim() !== "" ? label : noLabel}
              </li>
            ))}
          </ol>
        )}
      </div>
      {preview && (
        <details className="rounded-md border bg-card px-3 py-2">
          <summary className="cursor-pointer text-sm font-medium">
            {t("pageBlocks.linkedDragDropTry")}
          </summary>
          {preview}
        </details>
      )}
    </GroupBlockFrame>
  );
}
