import { useCallback, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Check, X } from "lucide-react";
import { blockClip, sortItemLabel } from "@/lib/sortActivity";
import { cn } from "@/lib/utils";
import { sortDragId, useSortSlot } from "./SortContext";
import { ItemWithAudio } from "./ItemWithAudio";
import { SortArrows } from "./SortArrows";
import { SortItemContent } from "./SortItemContent";

/**
 * One position of a sort activity (spec 086): the place where the teacher put `slotBlockId`, showing
 * whichever linked block is there now. Drag it onto another position of the same activity to swap the
 * two, or activate it (click, Enter or Space), then activate another to swap; activating it again
 * cancels, Escape clears. After a check it shows whether the position holds the right item. Rendered
 * only inside a SortProvider.
 */
export function SortItem({
  activityId,
  slotBlockId,
}: {
  activityId: string;
  slotBlockId: string;
}) {
  const { t } = useTranslation();
  const slot = useSortSlot(activityId, slotBlockId);
  const id = sortDragId(activityId, slot?.index ?? -1);
  const drag = useDraggable({
    id,
    data: slot?.dragData,
    disabled: !slot || slot.locked,
  });
  const drop = useDroppable({
    id,
    data: slot?.dragData,
    disabled: !slot || slot.locked,
  });
  const setRef = useCallback(
    (node: HTMLElement | null) => {
      drag.setNodeRef(node);
      drop.setNodeRef(node);
    },
    [drag, drop],
  );
  if (!slot) return null;

  const plain =
    sortItemLabel(slot.block) ||
    (slot.block.type === "IMAGE"
      ? t("pageBlocks.sortImage", { n: slot.index + 1 })
      : "");
  const name = [
    t("pageBlocks.sortPosition", { n: slot.index + 1, total: slot.total }),
    plain,
    slot.selected ? t("pageBlocks.sortSelected") : null,
    slot.mark === true ? t("pageBlocks.matchingMarkRight") : null,
    slot.mark === false ? t("pageBlocks.matchingMarkWrong") : null,
  ]
    .filter(Boolean)
    .join(", ");

  const frame = cn(
    "relative rounded-lg p-2 transition-shadow touch-none",
    slot.selected && "ring-4 ring-primary ring-offset-2",
    !slot.selected &&
      slot.mark === true &&
      "ring-2 ring-green-600 ring-offset-2",
    !slot.selected &&
      slot.mark === false &&
      "ring-2 ring-red-600 ring-offset-2",
    !slot.selected &&
      slot.mark === null &&
      drop.isOver &&
      !slot.dragging &&
      "ring-2 ring-dashed ring-primary ring-offset-2",
    slot.dragging && "opacity-40",
    !slot.locked && "cursor-grab",
  );
  const badge = (
    <span
      aria-hidden="true"
      className={cn(
        "absolute -left-2 -top-2 z-10 flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-full px-1 text-xs font-bold text-white",
        slot.mark === true
          ? "bg-green-600"
          : slot.mark === false
            ? "bg-red-600"
            : "bg-slate-500",
      )}
    >
      {slot.index + 1}
      {slot.mark === true && <Check className="h-3 w-3" />}
      {slot.mark === false && <X className="h-3 w-3" />}
    </span>
  );
  const state =
    slot.mark === true ? "correct" : slot.mark === false ? "wrong" : null;

  // The icon sits outside the draggable frame and follows the item wherever it goes (spec 097).
  const withAudio = (node: ReactNode) => (
    <ItemWithAudio
      blockId={slot.block.id}
      content={blockClip(slot.block)}
      name={plain}
      layout={slot.block.type === "TEXT" ? "fill" : "center"}
      keepRow
    >
      {node}
    </ItemWithAudio>
  );
  const withIcon = (node: ReactNode) =>
    slot.arrows ? (
      <SortArrows
        activityId={activityId}
        index={slot.index}
        total={slot.total}
        disabled={slot.locked}
        name={plain}
        onMove={slot.move}
      >
        {withAudio(node)}
      </SortArrows>
    ) : (
      withAudio(node)
    );

  if (slot.block.type === "BUTTON") {
    // The button itself is the focusable control.
    return withIcon(
      <div ref={setRef} {...drag.listeners} className={frame}>
        {badge}
        <SortItemContent
          block={slot.block}
          state={state}
          pressed={slot.selected}
          disabled={slot.locked}
          onActivate={slot.toggle}
        />
        <span className="sr-only">{name}</span>
      </div>,
    );
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      slot.toggle();
    } else if (e.key === "Escape") {
      slot.clear();
    }
  };
  return withIcon(
    <div
      ref={setRef}
      {...drag.listeners}
      role="button"
      tabIndex={slot.locked ? -1 : 0}
      aria-pressed={slot.selected}
      aria-disabled={slot.locked}
      aria-label={name}
      onClick={slot.locked ? undefined : slot.toggle}
      onKeyDown={slot.locked ? undefined : onKeyDown}
      className={cn(
        frame,
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {badge}
      <SortItemContent block={slot.block} />
    </div>,
  );
}
