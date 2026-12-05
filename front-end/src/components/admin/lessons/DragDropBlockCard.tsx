import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";
import { dragDropMissing, type DragDropContent } from "@/lib/pageBlocks";

interface Props {
  content: DragDropContent;
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live, clickable preview, shown once the activity is playable. */
  preview?: ReactNode;
}

/**
 * The builder's view of a drag-and-drop activity: its text, chips and explanation, what is still
 * missing before visitors can see it, and a try-it preview.
 */
export function DragDropBlockCard({ content, details, preview }: Props) {
  const { t } = useTranslation();
  const missing = dragDropMissing(content);
  const playable = missing.length === 0;
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.dragDropLabel")}
      </p>
      {details ?? (
        <div className="space-y-2">
          <p className="whitespace-pre-wrap font-medium">{content.prompt}</p>
          {content.bank.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {content.bank.map((chip) => (
                <li
                  key={chip.id}
                  className="rounded-md border bg-background px-2 py-1 text-sm"
                >
                  {chip.label}
                </li>
              ))}
            </ul>
          )}
          {content.explanation && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.activityExplanationShort")}: {content.explanation}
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
            {missing.includes("chips") && t("pageBlocks.dragDropMissingChips")}{" "}
            {missing.includes("accepted") &&
              t("pageBlocks.dragDropMissingAccepted")}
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
