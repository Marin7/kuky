import { useState } from "react";
import { lessonImageUrl } from "@/lib/lessonImages";
import type { ImageBlockContent } from "@/lib/pageBlocks";
import { SLIDE_IMAGE_MAX_HEIGHT } from "@/lib/slide";
import { useSlideScale } from "./SlideScaleContext";

/**
 * A lesson page image: natural size, centered, never wider than the text column. An empty alt
 * marks it decorative; the caption shows only when set. If the file cannot load, the slot
 * collapses to its alt text instead of breaking the layout.
 */
export function ImageBlockView({ content }: { content: ImageBlockContent }) {
  const [failed, setFailed] = useState(false);
  // Spec 085: inside a slide the cap is a share of the slide (35 % of its 720 px), not of the screen,
  // so a picture keeps the same proportion of the slide on every screen.
  const { inSlide } = useSlideScale();
  return (
    <figure className="my-4 text-center">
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
          // Never taller than 35% of the screen, so a big picture cannot push the rest of the
          // page (and its buttons) below the fold.
          className={`mx-auto h-auto w-auto max-w-full ${inSlide ? "" : "max-h-[35vh]"}`}
          style={inSlide ? { maxHeight: SLIDE_IMAGE_MAX_HEIGHT } : undefined}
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
