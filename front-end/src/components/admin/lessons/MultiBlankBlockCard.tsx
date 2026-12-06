import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { MULTI_BLANK_MAX_BLANKS } from "@/lib/pageBlocks";
import { GroupBlockFrame } from "@/components/lessons/GroupBlockView";

interface Props {
  prompt: string;
  explanation: string;
  /** Per blank: the linked box's label (`null` when the box no longer exists) and its accepted answers. */
  blanks: { label: string | null; answers: string[] }[];
  /** What keeps the block from visitors; empty when playable. */
  missing: ("blanks" | "inputs")[];
  /** The editor, shown instead of the read-only summary while editing. */
  details?: ReactNode;
  /** A live, clickable preview, shown once the block is playable. */
  preview?: ReactNode;
}

/** The builder's view of a multi-blank block: its instruction, linked boxes with their answers, visibility to visitors and a try-it preview. */
export function MultiBlankBlockCard({
  prompt,
  explanation,
  blanks,
  missing,
  details,
  preview,
}: Props) {
  const { t } = useTranslation();
  return (
    <GroupBlockFrame className="border-dashed bg-muted/40">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {t("pageBlocks.multiBlankLabel", {
          count: blanks.length,
          max: MULTI_BLANK_MAX_BLANKS,
        })}
      </p>
      {details ?? (
        <div className="space-y-1">
          {prompt !== "" && <p className="font-medium">{prompt}</p>}
          {blanks.map((b, i) => (
            <p key={i} className="text-sm text-muted-foreground">
              {t("pageBlocks.multiBlankGapShort", { n: i + 1 })}
              {b.label === null
                ? ` (${t("pageBlocks.multiBlankInputMissing")})`
                : b.label.trim() !== ""
                  ? ` (${b.label})`
                  : ""}
              : {b.answers.join(" · ")}
            </p>
          ))}
          {explanation && (
            <p className="text-sm text-muted-foreground">
              {t("pageBlocks.activityExplanationShort")}: {explanation}
            </p>
          )}
        </div>
      )}
      {missing.length === 0 ? (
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
            {missing.includes("blanks") && t("pageBlocks.multiBlankNeedBlanks")}
            {missing.includes("inputs") && t("pageBlocks.multiBlankNeedInputs")}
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
