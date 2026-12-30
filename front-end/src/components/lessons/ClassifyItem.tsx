import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Check, X } from "lucide-react";
import { blockClip, sortItemLabel } from "@/lib/sortActivity";
import { cn } from "@/lib/utils";
import {
  classifyHomeDragId,
  classifyItemDragId,
  useClassifyItem,
} from "./ClassifyContext";
import { ItemWithAudio } from "./ItemWithAudio";
import { SortItemContent } from "./SortItemContent";

/**
 * The draggable item of a classify activity (spec 087), shown at its home while unplaced and inside a
 * category frame once placed. Drag it onto a category, or activate it (click, Enter or Space) to select
 * it and then activate a category. Inside a frame (`placed`), activating it returns it home. After a
 * check it shows a right/wrong ring and icon.
 */
export function ClassifyDraggable({
  activityId,
  blockId,
  placed = false,
}: {
  activityId: string;
  blockId: string;
  placed?: boolean;
}) {
  const { t } = useTranslation();
  const item = useClassifyItem(activityId, blockId);
  const drag = useDraggable({
    id: classifyItemDragId(activityId, blockId),
    data: item?.itemData,
    disabled: !item || item.locked,
  });
  if (!item) return null;

  const plain =
    sortItemLabel(item.block) ||
    t("pageBlocks.classifyItemDefault", { n: item.index + 1 });
  const name = [
    plain,
    item.selected ? t("pageBlocks.sortSelected") : null,
    placed ? t("pageBlocks.classifyReturnHint") : null,
    item.mark === true ? t("pageBlocks.matchingMarkRight") : null,
    item.mark === false ? t("pageBlocks.matchingMarkWrong") : null,
  ]
    .filter(Boolean)
    .join(", ");
  const activate = placed ? item.giveBack : item.toggle;

  const frame = cn(
    "relative rounded-lg p-1.5 transition-shadow touch-none",
    item.selected && "ring-4 ring-primary ring-offset-2",
    !item.selected &&
      item.mark === true &&
      "ring-2 ring-green-600 ring-offset-2",
    !item.selected &&
      item.mark === false &&
      "ring-2 ring-red-600 ring-offset-2",
    item.dragging && "opacity-40",
    !item.locked && "cursor-grab",
  );
  const icon =
    item.mark === null ? null : (
      <span
        aria-hidden="true"
        className={cn(
          "absolute -right-2 -top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full text-white",
          item.mark ? "bg-green-600" : "bg-red-600",
        )}
      >
        {item.mark ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
      </span>
    );
  const state =
    item.mark === true ? "correct" : item.mark === false ? "wrong" : null;

  // The icon sits outside the draggable frame and follows the item wherever it goes (spec 097).
  const withIcon = (node: ReactNode) => (
    <ItemWithAudio
      blockId={blockId}
      content={blockClip(item.block)}
      name={plain}
      layout={item.block.type !== "TEXT" ? "center" : placed ? "start" : "fill"}
    >
      {node}
    </ItemWithAudio>
  );

  if (item.block.type === "BUTTON") {
    // The button itself is the focusable control.
    return withIcon(
      <div ref={drag.setNodeRef} {...drag.listeners} className={frame}>
        {icon}
        <SortItemContent
          block={item.block}
          state={state}
          pressed={item.selected}
          disabled={item.locked}
          onActivate={activate}
        />
        <span className="sr-only">{name}</span>
      </div>,
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      activate();
    } else if (e.key === "Escape") {
      item.clear();
    }
  };
  return withIcon(
    <div
      ref={drag.setNodeRef}
      {...drag.listeners}
      role="button"
      tabIndex={item.locked ? -1 : 0}
      aria-pressed={placed ? undefined : item.selected}
      aria-disabled={item.locked}
      aria-label={name}
      onClick={
        item.locked
          ? undefined
          : (e) => {
              e.stopPropagation();
              activate();
            }
      }
      onKeyDown={item.locked ? undefined : onKeyDown}
      className={cn(
        frame,
        "bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {icon}
      <SortItemContent block={item.block} />
    </div>,
  );
}

/**
 * An item's home on the page (spec 087): the item itself while unplaced, otherwise a faded dashed outline
 * that keeps its place, takes the item back when it is dropped there, and returns it when activated.
 * Rendered only inside a ClassifyProvider.
 */
export function ClassifyItem({
  activityId,
  blockId,
}: {
  activityId: string;
  blockId: string;
}) {
  const { t } = useTranslation();
  const item = useClassifyItem(activityId, blockId);
  const home = useDroppable({
    id: classifyHomeDragId(activityId, blockId),
    data: item?.homeData,
    disabled: !item || item.locked || item.categoryId === null,
  });
  if (!item) return null;
  if (item.categoryId === null) {
    return <ClassifyDraggable activityId={activityId} blockId={blockId} />;
  }
  const label = t("pageBlocks.classifyHome", {
    item:
      sortItemLabel(item.block) ||
      t("pageBlocks.classifyItemDefault", { n: item.index + 1 }),
  });
  return (
    <div
      ref={home.setNodeRef}
      role="button"
      tabIndex={item.locked ? -1 : 0}
      aria-label={label}
      aria-disabled={item.locked}
      onClick={item.locked ? undefined : item.giveBack}
      onKeyDown={
        item.locked
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                item.giveBack();
              }
            }
      }
      className={cn(
        "rounded-lg border-2 border-dashed border-muted-foreground/30 p-1.5 opacity-30",
        home.isOver && "border-primary opacity-60",
        !item.locked && "cursor-pointer",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      <div aria-hidden="true" className="invisible">
        <SortItemContent block={item.block} />
      </div>
    </div>
  );
}
