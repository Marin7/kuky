import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Check, X } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import type { TextInputBlockContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { targetDropId, useLinkedTarget } from "./LinkedDragDropContext";

/**
 * A text box linked as a drop target of a linked drag-and-drop activity (spec 075): it keeps its own
 * label as a caption and shows the text of the item placed in it, or a "drop here" hint. It is not a
 * typing field. Activating it places the selected item, or empties a filled target. Rendered only
 * inside a LinkedDragDropProvider (the public page).
 */
export function LinkedTargetBox({
  activityId,
  blockId,
  content,
}: {
  activityId: string;
  blockId: string;
  content: TextInputBlockContent;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  const target = useLinkedTarget(activityId, blockId);
  const { setNodeRef, isOver } = useDroppable({
    id: targetDropId(activityId, blockId),
    data: { activityId, targetId: blockId },
    disabled: target?.locked ?? false,
  });
  const label = content.label.trim();
  const word = target?.itemLabel ?? null;
  const n = (target?.index ?? 0) + 1;
  return (
    <div className="my-6 space-y-1.5">
      {label !== "" && (
        <span id={labelId} className="block text-sm font-medium">
          {label}
        </span>
      )}
      <button
        ref={setNodeRef}
        type="button"
        disabled={target?.locked}
        onClick={target?.activate}
        aria-labelledby={label !== "" ? labelId : undefined}
        aria-label={
          label === ""
            ? word
              ? t("pageBlocks.linkedDragDropTargetFilled", { n, word })
              : t("pageBlocks.linkedDragDropTargetEmpty", { n })
            : undefined
        }
        className={cn(
          "flex min-h-10 w-full items-center justify-between gap-2 rounded-md border-2 px-3 py-2 text-left text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-default",
          word
            ? "border-solid border-primary/60 bg-accent font-medium"
            : "border-dashed border-muted-foreground/50 text-muted-foreground",
          (isOver || (target?.armed && !word)) && "border-primary bg-primary/5",
          target?.correct && "border-green-600 ring-2 ring-green-500",
          target?.wrong && "border-red-600 ring-2 ring-red-500",
        )}
      >
        <span className="break-words">
          {word ?? t("pageBlocks.linkedDragDropDropHere")}
        </span>
        {target?.correct && (
          <Check
            className="h-4 w-4 shrink-0 text-green-700"
            aria-hidden="true"
          />
        )}
        {target?.wrong && (
          <X className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
