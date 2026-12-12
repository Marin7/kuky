# Research: Slide Layout for Lesson Pages

All `NEEDS CLARIFICATION` items from the Technical Context are resolved below. Spec clarifications (sessions 2026-12-12) are taken as given.

## R1 — Naming: "presentation", not "layout"

- **Decision**: In code and data the setting is the page **presentation**: column `presentation` / `published_presentation`, enum `PagePresentation { FLOW, SLIDE }`, endpoint `PUT /admin/lesson-pages/{id}/presentation`, front-end type `PagePresentation`. User-facing texts keep "Desplazamiento / Diapositiva".
- **Rationale**: "layout" already means the arrangement of blocks in rows and groups (`PageLayout.validate`, `PUT …/blocks/layout`, `lib/pageLayout.ts`, spec 065). Reusing the word would make both features hard to talk about and grep.
- **Alternatives**: `layout_mode` (still collides in conversation), `display_mode` (vague), a boolean `slide` (closes the door to a later third mode for no saving).

## R2 — Storage: a draft/published column pair on `lesson_pages`

- **Decision**: Migration `V63__page_presentation.sql` adds `presentation TEXT NOT NULL DEFAULT 'FLOW'` and `published_presentation TEXT NOT NULL DEFAULT 'FLOW'`, each with `CHECK (… IN ('FLOW','SLIDE'))`. `publishText` copies `published_presentation = presentation`; `restoreText` copies it back. The draft flag is set via the existing `markDraftChanged` only when the value changes.
- **Rationale**: Exactly the pattern of title/description (spec 079) and vocabulary (spec 084): publish, discard and status get the new field for free, and the existing defaults keep every page `FLOW` (FR-001, SC-006).
- **Alternatives**: a per-lesson column (rejected by the spec: per page); a column on blocks (meaningless); storing it only once without a published copy (breaks the draft/publish rule, FR-002).
- **Migration number**: V62 is the last on `release/v2`; the exam migrations are V33_x and sort earlier (see project memory), so `V63` is free.

## R3 — Endpoint: its own `PUT`, saved immediately

- **Decision**: `PUT /api/v1/admin/lesson-pages/{id}/presentation` with `{"presentation":"SLIDE"}` → `LessonPageAdminResponse`. Takes the lesson lock then the page lock like `update`; refuses `SLIDE` on a page whose lesson is `THEORY` with `IllegalArgumentException` → 422 `VALIDATION_ERROR` (FR-004). `FLOW` on a theory page is accepted (no-op).
- **Rationale**: The switch saves on click (clarification Q4) independently of the details form, which has its own Guardar and unsaved edits; folding it into `PUT /lesson-pages/{id}` would force sending (possibly unsaved) title/description. Mirrors spec 084's separate vocabulary endpoint.
- **Alternatives**: an optional field on `LessonPageRequest` (couples to the form); `PATCH` (no PATCH elsewhere in the API).

## R4 — Responses

- **Decision**: `presentation` is added to `LessonPageAdminResponse` (draft), `LessonPagePreviewResponse` (draft) and `LessonPageResponse` (public, **published** value). Not secret.
- **Rationale**: The learner page, the preview and the builder each need the matching version (FR-005).

## R5 — Fitting the slide: one `SlideStage` component with ResizeObserver

- **Decision**: A `SlideStage` component renders a fixed 1280-px-wide **design canvas** and scales it with CSS `transform: scale(s)` (`transform-origin: top left`, wrapper sized `1280·s × 720·s` so it takes the right space and can be centred). Two measurements, both with `ResizeObserver`:
  - the **slot** (available area: centre column width × height between the title/pills block and the bottom bar) → `s = min(slotW / 1280, slotH / 720, 1)` (FR-006, never above 100 %, clarification R2-Q1);
  - the **content** natural height `H` inside the canvas → extra shrink `k = min(1, 680 / H)` applied to the content (FR-009, clarification Q1). The canvas is 1280 × 720 with the page card's 20 px padding inside, so the **content area is 1240 × 680**: blocks lay out at 1240 px, are scaled by `k`, centred horizontally and top-aligned (clarification Q5).
  - Re-fit runs synchronously in the observer callback (no CSS transition) → SC-003 and FR-015.
- **Rationale**: CSS transforms don't affect layout, so blocks lay out exactly as at 1280 px on every screen (FR-008) and container queries inside groups (`@container`) still see the design width. ResizeObserver catches window resize, zoom, rotation, images loading and activity feedback appearing (FR-009) without polling.
- **Alternatives**: CSS `zoom` (non-standard history, inconsistent `getBoundingClientRect` across browsers, breaks dnd-kit maths differently); `vw`/`cqw`-based font sizes everywhere (needs every block view rewritten); re-flowing content at width `1280/k` when overfull (changes the arrangement Paula saw; can oscillate).

## R6 — When to fall back to scrolling (60 % rule) without flicker

- **Decision**: The decision uses only measurements that exist in **both** modes: the centre column's width and `window.innerHeight` minus the measured heights of the top chrome (title line + page pills) and the bottom bar. `fits = min(colW / 1280, availH / 720) >= 0.6`. For slide pages the centre column is always the widened slide column (R8) in both modes, so its width does not depend on the mode → no oscillation. Evaluated in a layout effect + resize listener before paint.
- **Rationale**: Measuring the stage slot itself would flip-flop (the slot disappears in scrolling mode). Clarification Q2 makes it a size rule, not a breakpoint.
- **Note**: A slide is shown only when the column is ≥ 768 px, so the viewport is ≥ 768 px and every `sm:` class inside blocks (`rowGrid.ts`) is active — rows render side by side as at design width. No `md:`/`lg:`/`xl:` classes exist inside `components/lessons` block views (checked), so viewport breakpoints can't make the canvas differ between screens.

## R7 — Keeping state when switching between slide and scrolling (FR-012)

- **Decision**: `SlideStage` always renders the **same element tree** (`outer > canvas > content > children`); `active` only changes class names and inline styles (`transform`, fixed width/height, `overflow`). The page card, `BlockRenderer` and its activity providers therefore stay mounted across a switch. The page subtree stays keyed by `page.id` as today (spec 078).
- **Rationale**: React remounts children when an ancestor's element type or position changes; keeping the tree identical preserves typed text, placements, turned cards and check results.
- **Alternatives**: lifting all activity state into the route (huge change); remounting and accepting the loss (violates FR-012).

## R8 — Page shell on slide pages

- **Decision**: For a page whose published presentation is `SLIDE` (non-theory), the centre column becomes a viewport-height flex column (`h-dvh flex flex-col`): top chrome → slot (`flex-1 min-h-0`, holds `SlideStage`) → bottom bar (no longer `sticky`, simply last). Its max width grows from `max-w-4xl` to the slide's design width plus padding, and `LESSON_VOCABULARY_GRID` gets a slide variant `SLIDE_VOCABULARY_GRID` whose middle track is `minmax(0, calc(1280px + 3rem))` (side columns unchanged, `minmax(14rem,1fr)`). The side columns exist only when the outline or the vocabulary is shown; without them the slide column is the full window width, capped at 1280 px + padding. When the 60 % rule falls back, the same column just stops being `h-dvh` and the page scrolls as today. A bottom bar is always rendered on slide pages (also signed out, single page) so the vocabulary toggle (R10) has a home and the slot height is stable.
- **Rationale**: `__root.tsx` already hides the site header/footer for `/lecciones/*`, so `h-dvh` is the whole screen; `dvh` handles mobile browser bars. SC-008 check at 1920×1080: middle track ≈ 1920 − 2×224 − gaps ≈ 1400 px ≥ 1280 → width-limited at 100 %; height ≈ 1080 − ~110 chrome − ~60 bar ≈ 900 ≥ 720 → `s = 1.0` (≥ 80 % ✓).

## R9 — Drag-and-drop inside a scaled stage (FR-010, SC-004)

- **Findings**: `LinkedDragDropContext` uses dnd-kit with a `DragOverlay` rendered **inside** the provider, i.e. inside the transformed canvas. A `position: fixed` element inside a transformed ancestor is positioned relative to that ancestor, so the overlay would be offset and scaled; droppable rects (from `getBoundingClientRect`) are already in screen pixels and are correct.
- **Decision**: Render the `DragOverlay` through `createPortal(…, document.body)` and wrap its content in `transform: scale(s·k)` (origin top-left) read from a new `SlideScaleContext` (value `1` outside a stage, so the scrolling page and the builder are unchanged). Draggables themselves don't move (the overlay does), so no transform modifier is needed. Pointer activation distance (6 px) stays in screen pixels, which is what learners feel.
- **Alternatives**: a `modifiers` function dividing deltas by scale (only needed when the dragged node itself moves — not our case); disabling the overlay inside slides (worse feedback).
- **Other overlays**: Radix popovers/selects/dialogs already portal to `body`; tooltips likewise. Matching activities are click-based. No other `fixed` elements inside block views (checked).

## R10 — Vocabulary on slide pages

- **Decision**: From `xl` (1280 px) with side columns: unchanged `VocabularyAside` in column 3. Below `xl` while the slide is active: the inline `VocabularySection` inside the card is hidden (class only, keeps the tree — R7) and a `VocabularySheetToggle` button "Vocabulario (N)" in the bottom bar opens a Shadcn `Sheet` with `side="bottom"` listing `VocabularyWordRow`s (clarification R2-Q2). The Sheet gives focus trap, Escape, overlay click and focus return; it is closed on every page visit because it lives in the `key={page.id}` subtree. In scrolling fallback the inline section shows as today.
- **Rationale**: Reuses existing primitives (`sheet.tsx`) and the existing row/card components.

## R11 — Images inside the slide

- **Decision**: `ImageBlockView` reads `SlideScaleContext`; inside a stage it caps height at `252px` (35 % of the 720-px slide) instead of `35vh`; elsewhere unchanged. Exposed as `SLIDE_IMAGE_MAX_HEIGHT` in `lib/slide.ts`.
- **Rationale**: `vh` inside a scaled canvas would vary with the screen and then be scaled again (edge case "Images"); a design-pixel cap keeps the same share of the slide everywhere.

## R12 — Builder: switch, live preview and fit indicator

- **Decision**:
  - `PresentationSwitch` (Shadcn `ToggleGroup`, two items) inside `PublishBar`'s row, shown only when `page.lessonKind !== "THEORY"`. Optimistic: set, call the endpoint, on failure restore and show the error (FR-017). Not part of `dirty`.
  - `SlidePreviewPanel`: when the draft presentation is `SLIDE`, fetches `GET /admin/lesson-pages/{id}/preview` and renders it inside a `SlideStage` (with `BlockRenderer localChecks`) at the panel's width; refetched after every successful save — the route already gets `onContentSaved` from `PageContentEditor`, `onSaved` from `PageDetailsForm` and `VocabularyEditor`, and the switch. Unsaved editor text isn't previewed (the preview shows the saved draft, like Vista previa).
  - `SlideFitIndicator` uses the content shrink `k` reported by `SlideStage` (`onFit`): `k = 1` → "Cabe en la diapositiva"; `0.5 ≤ k < 1` → "Demasiado contenido: los alumnos lo verán al N %"; `k < 0.5` → stronger warning (FR-018). `k` is independent of the screen, so the builder's verdict equals what learners get.
  - Route layout: on `SLIDE` pages the builder becomes `xl:grid xl:grid-cols-[minmax(0,48rem)_minmax(24rem,1fr)]` with the panel `xl:sticky xl:top-20` (below the sticky `PublishBar`); below `xl` the panel sits above the block list (clarification Q3). The panel is look-only for editing (blocks are still edited in the list) but its activities can be tried.
- **Rationale**: No slide-shaped editor (out of scope); the preview endpoint already returns the draft in the public shape with admin content.

## R13 — Vista previa matches learners

- **Decision**: `/panel/vista-previa/{pageId}` reuses the learner page shell for slide pages: the root hides the site header/footer for `/panel/vista-previa/*` too (one more `startsWith` in `__root.tsx`), and the route renders the amber banner as a slim line inside the top chrome, then the same `SlideStage` / scrolling fallback and bottom-bar vocabulary toggle. FLOW previews keep their current look apart from the hidden site header.
- **Rationale**: FR-019 "exactly as learners see it" — the site header would otherwise steal height and change the fit.

## R14 — Old browsers (FR-016)

- **Decision**: `SlideStage` activates only when `typeof ResizeObserver !== "undefined"`; otherwise it stays in scrolling mode. All target browsers (evergreen + iOS Safari ≥ 13.4) support it and CSS transforms.

## R15 — Testing approach

- **Decision**: JUnit integration `PagePresentationIntegrationTest` (set/get, draft flag only on change, publish/discard copy, public = published value, preview = draft, theory → 422, invalid value → 400, teacher-only 401/403, 404). Front end: pure helpers in `lib/slide.ts` (`stageScale`, `contentShrink`, `fitsAsSlide`, `fitLevel`) are side-effect free so they can be unit-tested if a runner is added; today lint + build + browser verification per quickstart (constitution).
