import { createContext, useContext, type ReactNode } from "react";
import type { BlockAudioRef } from "@/lib/pageBlocks";
import { cn } from "@/lib/utils";
import { ItemAudioButton } from "./ItemAudioButton";
import { useBlockAudio } from "./PageAudioContext";

// The row wraps: in a narrow column the icon drops under the item instead of squeezing it. Texts and fields
// ask for 7rem (or their own width, if shorter) before that happens; buttons and pictures for their full width.
const LAYOUTS = {
  /** The icon follows the item, both centred (buttons, pictures). */
  center: { row: "items-center justify-center", item: "max-w-full" },
  /** The icon follows the item, from the left (plain texts). */
  start: { row: "items-center", item: "max-w-max grow basis-28" },
  /** The item takes the free width (texts with an activity frame). */
  fill: { row: "items-center justify-center", item: "grow basis-28" },
  /** A labelled field: the icon lines up with the field, not with its label. */
  field: { row: "items-end justify-center", item: "grow basis-28" },
} as const;

/**
 * Inside a group: the id of the block whose sound icon goes in the frame's top-right corner, over the
 * group's picture, instead of beside the block (see `cornerIconBlock` in BlockRenderer).
 */
export const CornerIconContext = createContext<string | null>(null);

/**
 * An activity item with its sound icon beside it (spec 097). The icon is a sibling of the item, never
 * inside it: items are buttons and drag handles themselves. Without a clip (or outside a
 * PageAudioProvider) only the item is rendered, unchanged — unless `keepRow` is set.
 *
 * The row becomes "the block" for the page layout, so it carries the block's outer margin (`className`)
 * and clears its child's; groups can then remove it as they do for any block.
 */
export function ItemWithAudio({
  blockId,
  content,
  name,
  layout,
  className,
  keepRow = false,
  hideIcon = false,
  children,
}: {
  blockId: string;
  content: BlockAudioRef;
  /** The item's visible text, for the icon's accessible name. */
  name: string;
  layout: keyof typeof LAYOUTS;
  className?: string;
  /** Keep the row even without a clip, so a place whose item changes does not remount (and lose focus). */
  keepRow?: boolean;
  /** The activity plays the clip itself, on a right answer: only the item is rendered. */
  hideIcon?: boolean;
  children: ReactNode;
}) {
  const { hasAudio } = useBlockAudio(blockId, content);
  const inCorner = useContext(CornerIconContext) === blockId;
  if (hideIcon || (!hasAudio && !keepRow)) return <>{children}</>;
  if (inCorner) {
    return (
      <>
        {children}
        <div className="absolute right-2 top-2">
          <ItemAudioButton blockId={blockId} content={content} name={name} />
        </div>
      </>
    );
  }
  const { row, item } = LAYOUTS[layout];
  return (
    <div className={cn("flex flex-wrap gap-x-3 gap-y-1", row, className)}>
      <div className={cn("min-w-0 [&>*]:my-0", item)}>{children}</div>
      <ItemAudioButton blockId={blockId} content={content} name={name} />
    </div>
  );
}
