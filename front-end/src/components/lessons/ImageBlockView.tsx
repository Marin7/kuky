import { useState } from "react";
import { lessonImageUrl } from "@/lib/lessonImages";
import type { ImageBlockContent } from "@/lib/pageBlocks";

/**
 * A lesson page image: natural size, centered, never wider than the text column. An empty alt
 * marks it decorative; the caption shows only when set. If the file cannot load, the slot
 * collapses to its alt text instead of breaking the layout.
 */
export function ImageBlockView({ content }: { content: ImageBlockContent }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className="my-6 text-center">
      {failed ? (
        content.alt && (
          <p className="text-sm italic text-muted-foreground">{content.alt}</p>
        )
      ) : (
        <img
          src={lessonImageUrl(content.imageId, content.version)}
          alt={content.alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="mx-auto h-auto max-w-full"
        />
      )}
      {content.caption && (
        <figcaption className="mt-2 text-sm text-muted-foreground">
          {content.caption}
        </figcaption>
      )}
    </figure>
  );
}
