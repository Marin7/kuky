import type { PageBlock } from "@/lib/pageBlocks";
import { ButtonBlockView } from "./ButtonBlockView";
import { ImageBlockView } from "./ImageBlockView";
import { RichTextDocument } from "./RichTextDocument";

/**
 * What a sort item shows (spec 086): the linked block's own look — a button, a text or a picture —
 * without any behaviour of its own (links inside a text and the picture never act; activating the item
 * selects it). Shared by the item in its place and the dragged copy.
 */
export function SortItemContent({
  block,
  state,
  pressed,
  disabled,
  onActivate,
}: {
  block: PageBlock;
  state?: "correct" | "wrong" | null;
  pressed?: boolean;
  disabled?: boolean;
  /** For a button: its click (which also plays its clip, if any). Absent for the dragged copy. */
  onActivate?: () => void;
}) {
  if (block.type === "BUTTON") {
    return (
      <div className="flex justify-center py-1">
        <ButtonBlockView
          bare
          blockId={onActivate ? block.id : undefined}
          content={block.content}
          pressed={pressed}
          disabled={disabled}
          state={state ?? null}
          onClick={onActivate}
        />
      </div>
    );
  }
  if (block.type === "TEXT") {
    return (
      <div className="pointer-events-none select-none">
        <RichTextDocument doc={block.content} />
      </div>
    );
  }
  if (block.type === "IMAGE") {
    return (
      <div className="pointer-events-none select-none">
        <ImageBlockView content={block.content} />
      </div>
    );
  }
  return null;
}
