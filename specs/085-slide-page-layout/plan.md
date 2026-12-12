# Implementation Plan: Slide Layout for Lesson Pages

**Branch**: `085-slide-page-layout` (from `release/v2`) | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/085-slide-page-layout/spec.md`

## Summary

A lesson page of a regular lesson can be presented as a **slide** (Diapositiva) instead of the default **scrolling** page (Desplazamiento). A slide page draws its title, description and blocks on a fixed 1280 × 720 canvas. The canvas is scaled as a whole to fit the space between the lesson title line and the bottom bar, never above 100 % and never with a scroll. If the content is taller than the slide, it is shrunk further. When the slide would end up below 60 % (phones, small windows), the page falls back to scrolling and keeps its in-progress state. The setting belongs to the page's draft: publish, discard and status work as they do for the title.

Technical approach:

- **Back end**: add a draft/published column pair `presentation` / `published_presentation` (`FLOW`|`SLIDE`, migration `V63`) on `lesson_pages`.
  - The existing `publishText` / `restoreText` copy it.
  - One new teacher endpoint, `PUT /admin/lesson-pages/{id}/presentation`, sets the draft value. It refuses `SLIDE` on theory lessons with 422.
  - The value is added to the admin, preview and public page responses.
  - This follows the spec 084 vocabulary pattern exactly.
- **Front end**:
  - Pure fit maths lives in `lib/slide.ts`.
  - A `SlideStage` component (ResizeObserver plus CSS `transform: scale`, the same element tree whether active or not) renders the slide.
  - `useSlideFit` decides between slide and scrolling with the 60 % rule.
  - The lesson route gets a viewport-height shell for slide pages, with a wider centre column and an always-present bottom bar holding a `VocabularySheetToggle` below `xl`.
  - A `SlideScaleContext` makes images cap at 35 % of the slide and makes the drag-and-drop overlay portal out of the transform.
  - The builder gets `PresentationSwitch` (in the Publicar bar) and a sticky `SlidePreviewPanel` with `SlideFitIndicator`.
  - Vista previa reuses the learner shell (site header hidden).
  - The Páginas dialog gets a "Diapositiva" badge.

## Technical Context

**Language/Version**: Java 21 (back end), TypeScript 5 strict (front end)

**Primary Dependencies**:

- Back end: Spring Boot 3.5 (Web, Security, JDBC), Flyway 11.
- Front end: React 19, TanStack Start/Router, TailwindCSS 4, Shadcn UI (`ToggleGroup`, `Sheet`, `Badge`, all already in `components/ui`) and `@dnd-kit/core` (already used).
- **No new dependency.**

**Storage**: PostgreSQL 18. `V63__page_presentation.sql` adds two `TEXT NOT NULL DEFAULT 'FLOW'` columns with CHECKs on `lesson_pages` ([data-model.md](./data-model.md)).

**Testing**:

- Back end: JUnit/Spring integration test `PagePresentationIntegrationTest`, run in CI against a throwaway Postgres. It covers set/get, the draft flag only on change, publish/discard copying the value, public = published, preview = draft, theory → 422, invalid value → 400, 401/403/404.
- The existing `PageDraftPublishIntegrationTest` / `LessonPageIntegrationTest` assertions are extended for the new response field where they compare whole shapes.
- Front end: `npm run lint` and `npm run build`, plus browser verification with the [quickstart](./quickstart.md) scenarios (constitution).

**Target Platform**: Linux server (API); evergreen desktop browsers, iPadOS/iOS Safari and Android Chrome.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: re-fit within one frame of a resize (< 100 ms, SC-003). There are no extra network requests on the learner page; the builder preview refetches one page preview per save.

**Constraints**:

- Blocks lay out at the 1280-px design width on every screen (FR-008). Transforms don't affect layout, and `sm:` classes inside blocks are always active when a slide is shown (R6).
- Switching between slide and scrolling must not remount the page subtree (FR-012, R7).
- `position: fixed` inside the transformed canvas is broken, so the DragOverlay has to be portaled (R9).
- Answer secrecy is unchanged: `publicContent()` is still the only public accessor.

**Scale/Scope**:

- One teacher and a few hundred pages.
- Back end: 1 migration, 1 enum, 1 request DTO, 1 endpoint, 3 response DTOs and 1 model touched, and 1 new integration test.
- Front end: about 8 new modules/components (`lib/slide.ts`, `lib/useSlideFit.ts`, `SlideStage`, `SlideScaleContext`, `VocabularySheetToggle`, `PresentationSwitch`, `SlidePreviewPanel`, `SlideFitIndicator`, `PresentationBadge`) and about 9 files touched (two routes, builder route, root, `ImageBlockView`, `LinkedDragDropContext`, `VocabularySection` grid constants, `PublishBar`, `LessonPagesDialog`, `lib/lessonPages.ts`, three locale files).

No `NEEDS CLARIFICATION` remains; see [research.md](./research.md) (R1–R15).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|-----------|--------|
| **I. Simplicity First** | Two columns and one endpoint, following existing patterns (spec 079/084). Fitting is one component built on a browser primitive (CSS transform + ResizeObserver), with no library. Free positioning, a slide-shaped editor, themes and transitions are explicitly out of scope. A per-lesson setting and a CSS-`zoom` approach were rejected (R2, R5). | ✅ |
| **II. Component-Driven UI** | Every piece is a named component (`SlideStage`, `VocabularySheetToggle`, `PresentationSwitch`, `SlidePreviewPanel`, `SlideFitIndicator`, `PresentationBadge`) built on Shadcn `ToggleGroup`/`Sheet`/`Badge`. There is no raw DOM manipulation: measuring uses refs and ResizeObserver, and styles come from React props. | ✅ |
| **III. Evolution-Ready Architecture** | The API call and types live in `lib/lessonPages.ts`, and the fit maths in pure `lib/slide.ts`. Components only consume them. | ✅ |
| Development workflow | UI verified in a running browser with the quickstart; no dead code; feature branch named by the git extension convention. | ✅ |

The constitution lists Bun, but the repository uses npm. This mismatch predates this feature and doesn't affect it.

**Post-design re-check (after Phase 1)**: still passing. The data model is +2 columns, the contracts add one endpoint and one response field, and the UI reuses existing primitives. The only cross-cutting touches are a context read in `ImageBlockView` and a portal in `LinkedDragDropContext`, both inert outside a slide.

## Project Structure

### Documentation (this feature)

```text
specs/085-slide-page-layout/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   ├── api.md           # Phase 1 output (REST)
│   └── ui.md            # Phase 1 output (component contracts)
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
back-end/src/main/
├── resources/db/migration/
│   └── V63__page_presentation.sql                    # NEW: presentation / published_presentation
└── java/com/kuky/backend/lessons/
    ├── model/PagePresentation.java                   # NEW enum FLOW | SLIDE
    ├── model/LessonPage.java                         # + presentation, publishedPresentation
    ├── dto/UpdatePresentationRequest.java            # NEW {@NotNull presentation}
    ├── dto/LessonPageAdminResponse.java              # + presentation (draft)
    ├── dto/LessonPagePreviewResponse.java            # + presentation (draft)
    ├── dto/LessonPageResponse.java                   # + presentation (published)
    ├── repository/LessonPageRepository.java         # mapper; publishText/restoreText copy; updatePresentation
    ├── service/LessonPageService.java                # updatePresentation (lock, theory 422, flag on change); responses
    └── controller/LessonPageAdminController.java     # + PUT /lesson-pages/{id}/presentation
back-end/src/test/java/com/kuky/backend/lessons/
    └── PagePresentationIntegrationTest.java          # NEW

front-end/src/
├── lib/slide.ts                                      # NEW constants + pure fit maths
├── lib/useSlideFit.ts                                # NEW 60 % decision hook
├── lib/lessonPages.ts                                # + PagePresentation type, field on 3 shapes, setPagePresentation()
├── components/lessons/
│   ├── SlideStage.tsx                                # NEW scaled 16:9 canvas (same tree active/inactive)
│   ├── SlideScaleContext.tsx                         # NEW {inSlide, scale}
│   ├── VocabularySheetToggle.tsx                     # NEW bottom-bar button + bottom Sheet
│   ├── VocabularySection.tsx                         # + SLIDE_VOCABULARY_GRID (wider middle track)
│   ├── ImageBlockView.tsx                            # 252px cap inside a slide
│   └── LinkedDragDropContext.tsx                     # DragOverlay portaled + scaled
├── components/admin/lessons/
│   ├── PresentationSwitch.tsx                        # NEW ToggleGroup, optimistic save
│   ├── SlidePreviewPanel.tsx                         # NEW draft preview in a SlideStage
│   ├── SlideFitIndicator.tsx                         # NEW fits / shrunk N % / far too tall
│   ├── PresentationBadge.tsx                         # NEW "Diapositiva" label
│   ├── PublishBar.tsx                                # slot for the switch
│   └── LessonPagesDialog.tsx                         # + PresentationBadge
├── routes/lecciones.$lessonId.tsx                    # slide shell, SlideStage, useSlideFit, bottom bar always on slides
├── routes/panel_.vista-previa.$pageId.tsx            # learner shell for slide pages
├── routes/panel_.paginas.$pageId.tsx                 # switch, preview panel layout, refreshKey bumps
├── routes/__root.tsx                                 # also hide header/footer on /panel/vista-previa/*
└── i18n/locales/{es,ro,en}.ts                        # pagePresentation.* (builder, es), lessonView.vocabularySheet* (all)
```

**Structure Decision**: The existing web-application layout is kept. The setting lives in the `lessons` package next to title/description/vocabulary. The learner-side pieces go in `components/lessons` and the builder pieces in `components/admin/lessons`, like every other page feature.

## Complexity Tracking

No constitution violations.
