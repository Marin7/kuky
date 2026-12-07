import { useDraggable } from "@dnd-kit/core";
import type { ButtonBlockContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { itemDragId, useLinkedItem } from "./LinkedDragDropContext";

/**
 * A button linked as a draggable item of a linked drag-and-drop activity (spec 075). Drag it onto a
 * target (mouse or touch), or click it to select it and then activate a target. It stays where the
 * teacher put it and looks dimmed while it sits in a target. Rendered only inside a
 * LinkedDragDropProvider (the public page).
 */
export function LinkedItemButton({
  activityId,
  blockId,
  content,
}: {
  activityId: string;
  blockId: string;
  content: ButtonBlockContent;
}) {
  const item = useLinkedItem(activityId, blockId);
  const locked = item?.locked ?? false;
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: itemDragId(activityId, blockId),
    data: { activityId, itemId: blockId, content },
    disabled: locked,
  });
  return (
    <div
      ref={setNodeRef}
      {...listeners}
      className={cn(
        "touch-none",
        item?.placed && "opacity-50",
        isDragging && "opacity-30",
      )}
    >
      <ButtonBlockView
        blockId={blockId}
        content={content}
        disabled={locked}
        pressed={item?.selected ?? false}
        onClick={item?.toggle}
      />
    </div>
  );
}
