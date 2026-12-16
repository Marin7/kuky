import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ItemText } from "@/components/games/ItemText";
import {
  SORT_KINDS,
  type ChoiceSortCard,
  type SortKind,
} from "@/lib/choiceSort";
import { cn } from "@/lib/utils";

/**
 * The item in play (specs 093, 094): it flies in from above (no movement with reduced motion) and
 * can be dragged onto a box. Never shows its answer. The fly-in runs on the outer element and the
 * drag offset on the inner one, so the animation never overrides the drag.
 */
export function FlyingItem({
  kind,
  card,
  disabled,
}: {
  kind: SortKind;
  card: ChoiceSortCard;
  disabled: boolean;
}) {
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: "item",
    disabled,
  });
  const sentences = SORT_KINDS[kind].format === "GAP_SENTENCE";
  return (
    <div
      className={cn(
        "animate-gender-fly-in motion-reduce:animate-none",
        sentences && "w-full min-w-0 max-w-xl",
      )}
    >
      <div
        ref={setNodeRef}
        {...listeners}
        // No drag attributes: the boxes are the keyboard and screen-reader way to sort.
        style={{ transform: CSS.Translate.toString(transform) }}
        className={cn(
          "relative flex min-w-[10rem] max-w-full touch-none select-none flex-col items-center rounded-2xl border-2 border-primary/40 bg-card py-4 text-center shadow-md",
          sentences ? "px-4 sm:px-6" : "px-6",
          disabled ? "cursor-default" : "cursor-grab",
          isDragging && "z-20 cursor-grabbing shadow-xl ring-2 ring-primary",
        )}
      >
        <span
          className={cn(
            "max-w-full break-words font-display font-semibold",
            sentences
              ? "text-balance text-xl leading-snug sm:text-2xl"
              : "text-3xl sm:text-4xl",
          )}
        >
          <ItemText kind={kind} text={card.text} />
        </span>
        {card.hint && (
          <span className="mt-1 break-words text-sm text-muted-foreground">
            {card.hint}
          </span>
        )}
      </div>
    </div>
  );
}
