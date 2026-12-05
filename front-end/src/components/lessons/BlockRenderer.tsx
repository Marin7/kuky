import type { PageBlock } from "@/lib/pageBlocks";
import { ButtonBlockView } from "./ButtonBlockView";
import { ImageBlockView } from "./ImageBlockView";
import { RichTextDocument } from "./RichTextDocument";

/** A page's content blocks as a vertical stack. Renders nothing when there are none. */
export function BlockRenderer({ blocks }: { blocks: PageBlock[] }) {
  if (blocks.length === 0) return null;
  return (
    <div className="mt-6 space-y-6 border-t pt-6">
      {blocks.map((block) => {
        if (block.type === "TEXT") {
          return <RichTextDocument key={block.id} doc={block.content} />;
        }
        if (block.type === "IMAGE") {
          return <ImageBlockView key={block.id} content={block.content} />;
        }
        if (block.type === "BUTTON") {
          return <ButtonBlockView key={block.id} content={block.content} />;
        }
        return null;
      })}
    </div>
  );
}
