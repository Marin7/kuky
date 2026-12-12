# Data Model: Slide Layout for Lesson Pages

## Migration `V63__page_presentation.sql`

```text
ALTER TABLE lesson_pages
    ADD COLUMN presentation           TEXT NOT NULL DEFAULT 'FLOW'
        CONSTRAINT lesson_pages_presentation_check CHECK (presentation IN ('FLOW', 'SLIDE')),
    ADD COLUMN published_presentation TEXT NOT NULL DEFAULT 'FLOW'
        CONSTRAINT lesson_pages_published_presentation_check CHECK (published_presentation IN ('FLOW', 'SLIDE'));
```

- Every existing page becomes `FLOW` in both versions, and its status doesn't change (FR-001, SC-006).
- There is no new table, FK or index. Deleting a page removes the columns with it.
- The "theory pages are always `FLOW`" rule lives in the service (R3), not in a DB check, because the lesson kind is on `lessons`.

## Enum `PagePresentation` (back end `lessons.model`, front end `lib/lessonPages.ts`)

| Value | Meaning | User-facing label (es) |
|-------|---------|------------------------|
| `FLOW` | Today's scrolling page (default) | Desplazamiento |
| `SLIDE` | Fixed 16:9 slide, 1280 × 720 design px, scaled to fit | Diapositiva |

## `lesson_pages` columns involved

| Column | Version | Written by |
|--------|---------|------------|
| `presentation` | draft | `updatePresentation` (new); `restoreText` (discard: `presentation = published_presentation`) |
| `published_presentation` | published | `publishText` (publish: `published_presentation = presentation`) |
| `has_unpublished_changes` | state | `markDraftChanged`, only when the new value differs from the stored draft |

`LessonPage` (record) gains `PagePresentation presentation, PagePresentation publishedPresentation`.

## State transitions (existing draft/publish, now including presentation)

```text
DRAFT (never published) --Publicar--> PUBLISHED
PUBLISHED --switch presentation (changed)--> CHANGED
CHANGED --Publicar--> PUBLISHED          (published_presentation := presentation)
CHANGED --Descartar cambios--> PUBLISHED (presentation := published_presentation)
any --switch to the same value--> unchanged (no draft flag)
THEORY lesson page --switch to SLIDE--> refused (422), unchanged
```

## Client-only state (never stored)

| State | Owner | Lifetime |
|-------|-------|----------|
| Stage scale `s` = min(slotW/1280, slotH/720, 1) | `SlideStage` | recomputed on every resize |
| Content shrink `k` = min(1, 720/H) | `SlideStage` | recomputed on every content resize |
| Slide active (`fitsAsSlide`: scale ≥ 0.6) | lesson/preview route | recomputed on resize/rotation; switching keeps the page subtree mounted (R7) |
| Vocabulary sheet open | `VocabularySheetToggle` | page visit (`key={page.id}` subtree) |
| Builder switch pending/error | `PresentationSwitch` | until the save answers |

## Constants (front end `lib/slide.ts`)

| Name | Value | Used for |
|------|-------|----------|
| `SLIDE_WIDTH` / `SLIDE_HEIGHT` | 1280 / 720 | design canvas |
| `SLIDE_PADDING` | 20 | page-card padding inside the canvas |
| `SLIDE_CONTENT_WIDTH` / `SLIDE_CONTENT_HEIGHT` | 1240 / 680 | content area: block layout width and shrink reference |
| `SLIDE_MIN_SCALE` | 0.6 | scrolling fallback threshold (FR-012) |
| `SLIDE_WARN_SHRINK` | 0.5 | "far too tall" warning in the builder (FR-018) |
| `SLIDE_IMAGE_MAX_HEIGHT` | 252 (35 % of 720) | image height cap inside a slide (R11) |
