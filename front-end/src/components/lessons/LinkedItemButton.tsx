import { useDraggable } from "@dnd-kit/core";
import type { ButtonBlockContent } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ButtonBlockView } from "./ButtonBlockView";
import { ItemWithAudio } from "./ItemWithAudio";
import { itemDragId, useLinkedItem } from "./LinkedDragDropContext";

/**
 * A button linked as a draggable item of a linked drag-and-drop activity (spec 075). Drag it onto a
 * target (mouse or touch), or click it to select it and then activate a target. It stays where the
 * teacher put it and looks dimmed while it sits in a target. Rendered only inside a
 * LinkedDragDropProvider (the public page). Pill-shaped and without the usual button margins, so a
 * row of items sits close to its group frame. Its clip, if any, plays only from the icon beside it, which is
 * outside the draggable node (spec 097); in an instant activity there is no icon, the clip plays when the
 * item is placed right.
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
  // The draggable node is only as wide as the button (inline-flex, centred by the outer div): the drag
  // overlay takes its size and position, so the dragged copy stays exactly under the pointer.
  const button = (
    <div
      ref={setNodeRef}
      {...listeners}
      className={cn(
        "inline-flex max-w-full touch-none",
        item?.placed && "opacity-50",
        isDragging && "opacity-30",
      )}
    >
      <ButtonBlockView
        content={content}
        disabled={locked}
        pressed={item?.selected ?? false}
        onClick={item?.toggle}
        bare
        pill
      />
    </div>
  );
  return (
    <div className="flex justify-center">
      {item?.instant ? (
        button
      ) : (
        <ItemWithAudio
          blockId={blockId}
          content={content}
          name={content.label}
          layout="center"
        >
          {button}
        </ItemWithAudio>
      )}
    </div>
  );
}
