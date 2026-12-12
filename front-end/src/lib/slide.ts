// Spec 085: slide pages. A page presented as a SLIDE is drawn on a fixed 1280 × 720 canvas (the page
// card, with its 20 px padding inside) and scaled as a whole to fit the screen. These are the sizes
// and the pure fit maths shared by the learner page, the teacher preview and the builder.

/** The slide's design size, in design pixels. */
export const SLIDE_WIDTH = 1280;
export const SLIDE_HEIGHT = 720;
/** The page card's padding inside the canvas (Tailwind `p-5`). */
export const SLIDE_PADDING = 20;
/** The content area inside the padding: blocks lay out at this width; the shrink is measured against this height. */
export const SLIDE_CONTENT_WIDTH = SLIDE_WIDTH - 2 * SLIDE_PADDING;
export const SLIDE_CONTENT_HEIGHT = SLIDE_HEIGHT - 2 * SLIDE_PADDING;
/** Below this scale the slide would be too small to read: the page falls back to scrolling (FR-012). */
export const SLIDE_MIN_SCALE = 0.6;
/** Content shrunk below this is "far too tall": the builder warns more strongly (FR-018). */
export const SLIDE_WARN_SHRINK = 0.5;
/** Image height cap inside a slide: 35 % of the slide, like the 35vh cap of scrolling pages. */
export const SLIDE_IMAGE_MAX_HEIGHT = Math.round(SLIDE_HEIGHT * 0.35);

/**
 * FR-006: the scale at which the whole slide fits a slot of `slotW` × `slotH` pixels — as large as
 * possible, never above 100 % of the design size.
 */
export function stageScale(slotW: number, slotH: number): number {
  if (!(slotW > 0) || !(slotH > 0)) return 0;
  return Math.min(slotW / SLIDE_WIDTH, slotH / SLIDE_HEIGHT, 1);
}

/**
 * FR-009: the extra shrink applied to content `contentH` design pixels tall so it fits the content
 * area; 1 when it already fits.
 */
export function contentShrink(contentH: number): number {
  if (!(contentH > 0)) return 1;
  return Math.min(1, SLIDE_CONTENT_HEIGHT / contentH);
}

/**
 * FR-012: whether a slide page is shown as a slide in a column `colW` wide with `availH` pixels of
 * height left between the top chrome and the bottom bar (otherwise it scrolls).
 */
export function fitsAsSlide(colW: number, availH: number): boolean {
  return stageScale(colW, availH) >= SLIDE_MIN_SCALE;
}

export type SlideFitLevel = "fits" | "shrunk" | "farTooTall";

/** FR-018: how the builder describes a content shrink `k`. */
export function fitLevel(k: number): SlideFitLevel {
  if (k >= 0.999) return "fits";
  return k >= SLIDE_WARN_SHRINK ? "shrunk" : "farTooTall";
}
