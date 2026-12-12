import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  SLIDE_CONTENT_WIDTH,
  SLIDE_HEIGHT,
  SLIDE_PADDING,
  SLIDE_WIDTH,
  contentShrink,
  stageScale,
} from "@/lib/slide";
import { SlideScaleContext } from "./SlideScaleContext";

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface SlideFit {
  /** Stage scale: how the 1280 × 720 slide is scaled to fit the slot (≤ 1). */
  scale: number;
  /** Extra shrink of content taller than the slide (1 when it fits). */
  shrink: number;
}

interface Props {
  /** Draw the page as a slide; false renders today's page card. */
  active: boolean;
  /** Called after every re-fit (the builder shows `shrink`). */
  onFit?: (fit: SlideFit) => void;
  /** Classes of the outer slot (an active slide fills it: give it a definite height). */
  className?: string;
  /** Accessible label of the page card section. */
  "aria-label"?: string;
  children: ReactNode;
}

/**
 * Spec 085: a lesson page card that can be drawn as a fixed 16:9 slide.
 *
 * Active: a 1280 × 720 canvas (the card, 20 px padding inside) scaled uniformly with a CSS transform
 * to the largest size that fits the slot, never above 100 %, centred. Blocks lay out at the content
 * width (1240 px) whatever the screen, so the slide looks the same everywhere, only bigger or smaller.
 * Content taller than the content area is shrunk as a whole until it fits (FR-009): never clipped,
 * never scrolling. Re-fits on every size change of the slot or of the content (resize, zoom,
 * rotation, images loading, activity feedback appearing), without any animation.
 *
 * Inactive: today's scrolling page card. The ELEMENT TREE IS THE SAME in both modes (only classes and
 * inline styles change), so switching between them never remounts the blocks and keeps what the
 * learner typed or answered (FR-012). Without ResizeObserver (very old browsers) it stays inactive.
 */
export function SlideStage({
  active,
  onFit,
  className = "",
  children,
  ...rest
}: Props) {
  const canFit = typeof ResizeObserver !== "undefined";
  const on = active && canFit;
  const slotRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState({ w: 0, h: 0 });
  const [contentH, setContentH] = useState(0);

  useIsoLayoutEffect(() => {
    if (!on) return;
    const slotEl = slotRef.current;
    const contentEl = contentRef.current;
    if (!slotEl || !contentEl) return;
    // Layout sizes (offset*) are not affected by transforms, so the measures are in design pixels.
    const measure = () => {
      setSlot((prev) =>
        prev.w === slotEl.clientWidth && prev.h === slotEl.clientHeight
          ? prev
          : { w: slotEl.clientWidth, h: slotEl.clientHeight },
      );
      setContentH(contentEl.offsetHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(slotEl);
    observer.observe(contentEl);
    return () => observer.disconnect();
  }, [on]);

  const scale = on ? stageScale(slot.w, slot.h) : 1;
  const shrink = on ? contentShrink(contentH) : 1;

  useEffect(() => {
    if (on && scale > 0) onFit?.({ scale, shrink });
  }, [on, scale, shrink, onFit]);

  const context = useMemo(
    () => ({ inSlide: on, scale: on ? scale * shrink : 1 }),
    [on, scale, shrink],
  );

  const frameStyle: CSSProperties | undefined = on
    ? {
        position: "absolute",
        left: Math.max(0, (slot.w - SLIDE_WIDTH * scale) / 2),
        top: Math.max(0, (slot.h - SLIDE_HEIGHT * scale) / 2),
        width: SLIDE_WIDTH * scale,
        height: SLIDE_HEIGHT * scale,
        visibility: scale > 0 ? undefined : "hidden",
      }
    : undefined;
  const canvasStyle: CSSProperties | undefined = on
    ? {
        width: SLIDE_WIDTH,
        height: SLIDE_HEIGHT,
        padding: SLIDE_PADDING,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
      }
    : undefined;
  const contentStyle: CSSProperties | undefined = on
    ? {
        width: SLIDE_CONTENT_WIDTH,
        transform: shrink < 1 ? `scale(${shrink})` : undefined,
        transformOrigin: "top center",
      }
    : undefined;

  return (
    <SlideScaleContext.Provider value={context}>
      <div
        ref={slotRef}
        className={`${on ? "relative min-h-0 overflow-hidden" : ""} ${className}`}
      >
        <section
          aria-live="polite"
          aria-label={rest["aria-label"]}
          style={frameStyle}
          className={`rounded-lg border bg-card ${on ? "overflow-hidden" : "p-5"}`}
        >
          <div
            style={canvasStyle}
            className={on ? "box-border overflow-hidden" : undefined}
          >
            <div ref={contentRef} style={contentStyle}>
              {children}
            </div>
          </div>
        </section>
      </div>
    </SlideScaleContext.Provider>
  );
}
