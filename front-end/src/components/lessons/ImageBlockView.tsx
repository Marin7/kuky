import { useState } from "react";
import { lessonImageUrl } from "@/lib/lessonImages";
import type { ImageBlockContent } from "@/lib/pageBlocks";
import { SLIDE_IMAGE_MAX_HEIGHT } from "@/lib/slide";
import { useSlideScale } from "./SlideScaleContext";

/**
 * A lesson page image: natural size, centered, never wider than the text column. An empty alt
 * marks it decorative; the caption shows only when set. If the file cannot load, the slot
 * collapses to its alt text instead of breaking the layout.
 *
 * Spec 088 (an image linked as an activity answer, see `LinkedImageAnswer`): `decorativeImg` gives
 * the `<img>` an empty alt because the clickable wrapper already carries the name; `fallbackLabel`
 * keeps a broken picture visible as a bordered placeholder (its alt, else this label) so the answer
 * can still be chosen; `bare` drops the outer margin so the wrapper's ring hugs the picture.
 */
export function ImageBlockView({
  content,
  decorativeImg = false,
  fallbackLabel,
  bare = false,
}: {
  content: ImageBlockContent;
  decorativeImg?: boolean;
  fallbackLabel?: string;
  bare?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  // Spec 085: inside a slide the cap is a share of the slide (35 % of its 720 px), not of the screen,
  // so a picture keeps the same proportion of the slide on every screen.
  const { inSlide } = useSlideScale();
  const placeholder = content.alt || fallbackLabel;
  return (
    <figure className={bare ? "m-0 text-center" : "my-4 text-center"}>
      {failed ? (
        fallbackLabel !== undefined ? (
          <span className="flex min-h-16 min-w-32 items-center justify-center rounded-md border border-dashed px-4 py-3 text-sm italic text-muted-foreground">
            {placeholder}
          </span>
        ) : (
          content.alt && (
            <p className="text-sm italic text-muted-foreground">
              {content.alt}
            </p>
          )
        )
      ) : (
        <img
          src={lessonImageUrl(content.imageId, content.version)}
          alt={decorativeImg ? "" : content.alt}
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
