import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { classifyCategoryDragId, useClassifyCategory } from "./ClassifyContext";
import { ClassifyDraggable } from "./ClassifyItem";

/**
 * A category of a classify activity (spec 087): the group's frame with its own content (`groupChildren`,
 * the group's rows as on any page; absent in the builder try-it), followed by the items placed there in a
 * wrapping row. The frame is a drop target and a button: with an item selected, activating it places the
 * item here. An empty category still shows its frame with a "Suelta aquí" hint. Rendered only inside a
 * ClassifyProvider.
 */
export function ClassifyCategoryFrame({
  activityId,
  categoryId,
  groupChildren,
  compact = false,
}: {
  activityId: string;
  categoryId: string;
  groupChildren?: ReactNode;
  /** Smaller frame for the builder try-it. */
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const category = useClassifyCategory(activityId, categoryId);
  const drop = useDroppable({
    id: classifyCategoryDragId(activityId, categoryId),
    data: category?.data,
    disabled: !category || category.locked,
  });
  if (!category) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      category.activate();
    } else if (e.key === "Escape") {
      category.clear();
    }
  };
  const label = t("pageBlocks.classifyCategoryAria", {
    name: category.name,
    count: category.placed.length,
  });
  return (
    <div
      ref={drop.setNodeRef}
      role="button"
      tabIndex={category.locked ? -1 : 0}
      aria-label={label}
      aria-disabled={category.locked}
      onClick={category.locked ? undefined : category.activate}
      onKeyDown={category.locked ? undefined : onKeyDown}
      className={cn(
        "@container min-w-0 rounded-lg border bg-muted/20 transition-shadow",
        compact ? "space-y-2 p-2" : "space-y-4 p-4",
        "[&>*>:first-child]:mt-0 [&>*>:last-child]:mb-0",
        category.armed && !category.locked && "border-dashed border-primary",
        drop.isOver && "ring-2 ring-primary ring-offset-2",
        !category.locked && category.armed && "cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {groupChildren ?? (
        <p className="text-sm font-semibold">{category.name}</p>
      )}
      {category.placed.length > 0 ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {category.placed.map((id) => (
            <ClassifyDraggable
              key={id}
              activityId={activityId}
              blockId={id}
              placed
            />
          ))}
        </div>
      ) : (
        !category.locked && (
          <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
            {t("pageBlocks.classifyDropHere")}
          </p>
        )
      )}
    </div>
  );
}
