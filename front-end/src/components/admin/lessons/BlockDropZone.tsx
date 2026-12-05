import { useDraggable, useDroppable } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { useTranslation } from "react-i18next";

/** Data carried by a drop zone; read back in the editor's `onDragEnd`. */
export type DropTarget =
  | { kind: "row"; index: number }
  | { kind: "beside"; targetId: string; side: "left" | "right" }
  | { kind: "groupRow"; groupId: string; index: number };

/**
 * A thin full-width zone between rows ("put the block alone on its own row here"). Rendered only
 * while a drag is active, so it takes no room otherwise.
 */
export function RowDropZone({ index }: { index: number }) {
  const { t } = useTranslation();
  const data: DropTarget = { kind: "row", index };
  const { setNodeRef, isOver } = useDroppable({ id: `row:${index}`, data });
  return (
    <div
      ref={setNodeRef}
      aria-label={t("pageBlocks.dropNewRow")}
      className={`flex h-7 items-center justify-center rounded-md border-2 border-dashed text-xs transition-colors ${
        isOver
          ? "border-primary bg-primary/15 text-primary"
          : "border-muted-foreground/30 text-muted-foreground"
      }`}
    >
      {isOver ? t("pageBlocks.dropNewRow") : null}
    </div>
  );
}

/** One half of a block ("insert beside it"), overlaid on the block while a drag is active. */
export function BesideDropZone({
  targetId,
  side,
}: {
  targetId: string;
  side: "left" | "right";
}) {
  const { t } = useTranslation();
  const data: DropTarget = { kind: "beside", targetId, side };
  const { setNodeRef, isOver } = useDroppable({
    id: `beside:${targetId}:${side}`,
    data,
  });
  return (
    <div
      ref={setNodeRef}
      aria-label={t(
        side === "left" ? "pageBlocks.dropLeft" : "pageBlocks.dropRight",
      )}
      className={`absolute inset-y-0 z-10 w-1/2 rounded-md transition-colors ${
        side === "left" ? "left-0" : "right-0"
      } ${
        isOver
          ? `bg-primary/20 ${side === "left" ? "border-l-4" : "border-r-4"} border-primary`
          : ""
      }`}
    />
  );
}

/** The grip a block is dragged by. Disabled while a save or an editor is in progress. */
export function DragHandle({
  id,
  disabled,
}: {
  id: string;
  disabled: boolean;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef } = useDraggable({ id, disabled });
  return (
    <button
      type="button"
      ref={setNodeRef}
      disabled={disabled}
      aria-label={t("pageBlocks.dragHandle")}
      title={t("pageBlocks.dragHandle")}
      className="inline-flex h-8 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="h-4 w-4" />
    </button>
  );
}

/** "Put the dragged block on its own row at this place inside the group" — shown while a valid drag is active. */
export function GroupDropZone({
  groupId,
  index,
}: {
  groupId: string;
  index: number;
}) {
  const { t } = useTranslation();
  const data: DropTarget = { kind: "groupRow", groupId, index };
  const { setNodeRef, isOver } = useDroppable({
    id: `group:${groupId}:${index}`,
    data,
  });
  return (
    <div
      ref={setNodeRef}
      className={`flex h-9 items-center justify-center rounded-md border-2 border-dashed text-xs transition-colors ${
        isOver
          ? "border-primary bg-primary/15 text-primary"
          : "border-muted-foreground/40 text-muted-foreground"
      }`}
    >
      {t("pageBlocks.dropIntoGroup")}
    </div>
  );
}
