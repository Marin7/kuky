import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { GenderSortCard } from "@/lib/genderSort";
import { cn } from "@/lib/utils";

/**
 * The word in play (spec 093): it flies in from above (no movement with reduced motion) and can
 * be dragged onto "el" or "la". Never shows an article. The fly-in runs on the outer element and
 * the drag offset on the inner one, so the animation never overrides the drag.
 */
export function FlyingWord({
  card,
  disabled,
}: {
  card: GenderSortCard;
  disabled: boolean;
}) {
  const { listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: "word",
    disabled,
  });
  return (
    <div className="animate-gender-fly-in motion-reduce:animate-none">
      <div
        ref={setNodeRef}
        {...listeners}
        // No drag attributes: the boxes are the keyboard and screen-reader way to sort.
        style={{ transform: CSS.Translate.toString(transform) }}
        className={cn(
          "relative flex min-w-[10rem] max-w-full touch-none select-none flex-col items-center rounded-2xl border-2 border-primary/40 bg-card px-6 py-4 text-center shadow-md",
          disabled ? "cursor-default" : "cursor-grab",
          isDragging && "z-20 cursor-grabbing shadow-xl ring-2 ring-primary",
        )}
      >
        <span className="break-words font-display text-3xl font-semibold sm:text-4xl">
          {card.word}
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
