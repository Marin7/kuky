# UI Contract: Slide Layout Components

These are the front-end component contracts other parts of the code depend on.

## `lib/slide.ts` (pure, no React)

```ts
export const SLIDE_WIDTH = 1280, SLIDE_HEIGHT = 720;
export const SLIDE_PADDING = 20, SLIDE_CONTENT_WIDTH = 1240, SLIDE_CONTENT_HEIGHT = 680;
export const SLIDE_MIN_SCALE = 0.6, SLIDE_WARN_SHRINK = 0.5;
export const SLIDE_IMAGE_MAX_HEIGHT = 252;
stageScale(slotW: number, slotH: number): number           // min(slotW/1280, slotH/720, 1), ≥ 0
contentShrink(contentH: number): number                     // min(1, SLIDE_CONTENT_HEIGHT / contentH); 1 for contentH ≤ 0
fitsAsSlide(colW: number, availH: number): boolean         // min(colW/1280, availH/720) >= 0.6
fitLevel(k: number): "fits" | "shrunk" | "farTooTall"       // 1 → fits; ≥ 0.5 → shrunk; < 0.5 → farTooTall
```

## `SlideStage` (`components/lessons/SlideStage.tsx`)

```ts
props: {
  active: boolean;                 // false → renders children as a normal block (same element tree)
  onFit?: (fit: { scale: number; shrink: number }) => void;  // called on every re-fit
  className?: string;              // applied to the outer slot
  children: ReactNode;             // the page card content (title, description, BlockRenderer…)
}
```

- When `active`, the stage fills its parent (which must have a definite height). It draws a 1280 × 720 canvas scaled by `scale`, centred, with the card look (border, `bg-card`, rounded corners). The content is laid out at 1240 px (the canvas minus 20 px padding), scaled by `shrink`, top-aligned and centred horizontally. Nothing scrolls, and overflow is hidden only after shrinking, so it never clips.
- It provides `SlideScaleContext` = `{ inSlide: boolean; scale: number }`, where `scale` is the total visual scale (`scale × shrink`). The default outside a stage is `{ inSlide: false, scale: 1 }`.
- Element tree identical for `active` true/false (R7). No transitions on fit changes.

## `SlideScaleContext` consumers

| Consumer | Behaviour inside a slide |
|----------|--------------------------|
| `ImageBlockView` | `max-height: 252px` instead of `35vh` |
| `LinkedDragDropContext` | `DragOverlay` portaled to `document.body`, content wrapped in `scale(scale)` |

## `useSlideFit` (`lib/useSlideFit.ts`)

```ts
useSlideFit(enabled: boolean, refs: { column: RefObject<HTMLElement>; top: RefObject<HTMLElement>; bottom: RefObject<HTMLElement> }): boolean
```

Returns whether a slide page should be shown as a slide. It is `false` when the feature is disabled, before the first measurement (no SSR guess), or when `ResizeObserver` is missing. It is evaluated in a layout effect and on resize/orientation change.

## Builder components (`components/admin/lessons/`)

| Component | Contract |
|-----------|----------|
| `PresentationSwitch` | `{ pageId, value: PagePresentation, onSaved(page: AdminLessonPage) }`. A two-item toggle group, optimistic: on failure it reverts and shows the error. Hidden for theory lessons by its caller. |
| `SlidePreviewPanel` | `{ pageId, refreshKey: number }`. Fetches the draft preview and renders it in a `SlideStage` with `BlockRenderer localChecks`, together with `SlideFitIndicator`. |
| `SlideFitIndicator` | `{ shrink: number }`. Shows the `fitLevel` message with a percentage (`Math.round(shrink × 100)`). |

## Learner components

| Component | Contract |
|-----------|----------|
| `VocabularySheetToggle` | `{ words: VocabularyWord[] }`. Renders nothing for `[]`. Otherwise a "Vocabulario (N)" button that opens a bottom `Sheet` with the `VocabularyWordRow` list. Closed on mount. |
| `PresentationBadge` | Small "Diapositiva" label next to `PageStatusBadge` in `LessonPagesDialog` when the draft presentation is `SLIDE`. |
