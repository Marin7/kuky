# Tasks: Slide Layout for Lesson Pages

**Input**: Design documents from `specs/085-slide-page-layout/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md)

**Tests**: The plan calls for one Spring integration test (`PagePresentationIntegrationTest`), following the house practice for lessons features, so it is included. Integration tests run in CI only (`./gradlew test` skips them locally). There is no front-end test runner: front-end checks are `npm run lint`, `npm run build` and the browser.

**Browser verification (constitution)**: every story ends with a browser-check task. A story's UI tasks are not complete until that check passes.

**Paths**:

- `BE` = `back-end/src/main/java/com/kuky/backend/lessons`
- `BT` = `back-end/src/test/java/com/kuky/backend/lessons`
- `FE` = `front-end/src`

**Naming**: in code the setting is the page **presentation** (`FLOW` | `SLIDE`), never "layout", which already means the arrangement of blocks into rows and groups (research R1). User-facing labels: *Desplazamiento* / *Diapositiva*.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 learner slide, US2 builder switch and preview, US3 overfull slides, US4 small screens and vocabulary, US5 theory lessons

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V63__page_presentation.sql`, exactly as in data-model.md, with a header comment citing spec 085. It adds `presentation` and `published_presentation` (`TEXT NOT NULL DEFAULT 'FLOW'`, each with a named `CHECK (… IN ('FLOW','SLIDE'))`) to `lesson_pages`.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: The stored setting, its API and the response field, plus the shared front-end types, fit maths and the `SlideStage` canvas that both the learner page (US1) and the builder preview (US2) render.

### Back end: storage and API

- [X] T002 [P] Create `BE/model/PagePresentation.java`, an enum `FLOW, SLIDE`, with a Javadoc saying it is the page's presentation (spec 085). "Layout" is the block arrangement.
- [X] T003 Add `PagePresentation presentation, PagePresentation publishedPresentation` (after `publishedVocabulary`) to `BE/model/LessonPage.java` and update its Javadoc. Fix every constructor call site the compiler finds.
- [X] T004 In `BE/repository/LessonPageRepository.java`:
  - map `presentation` / `published_presentation` with `PagePresentation.valueOf` in `MAPPER`;
  - add `published_presentation = presentation` to `publishText` and `presentation = published_presentation` to `restoreText`, updating both Javadocs;
  - add `updatePresentation(UUID id, PagePresentation p)`, which runs `UPDATE lesson_pages SET presentation = :p, updated_at = now() WHERE id = :id`.
- [X] T005 [P] Create `BE/dto/UpdatePresentationRequest.java`, a record `(@NotNull PagePresentation presentation)`, with a Javadoc citing spec 085.
- [X] T006 [P] Add `PagePresentation presentation` as the last component of `BE/dto/LessonPageAdminResponse.java` (draft), `BE/dto/LessonPagePreviewResponse.java` (draft) and `BE/dto/LessonPageResponse.java` (published), each with a Javadoc line saying which version it carries.
- [X] T007 In `BE/service/LessonPageService.java`:
  - pass `p.presentation()` in `toAdmin`, `page.presentation()` in `preview`, and `p.publishedPresentation()` in `getLessonView`;
  - add `updatePresentation(UUID id, UpdatePresentationRequest req)`:
    1. `lockAndReload(id)`, then `pages.lockPage(id)`.
    2. If `req.presentation() == SLIDE` and the lesson kind is `THEORY`, throw `IllegalArgumentException("Las lecciones de teoría no pueden mostrarse como diapositiva.")`.
    3. Only if the value differs from `page.presentation()`: call `pages.updatePresentation` and `pages.markDraftChanged`.
    4. Return `toAdmin(reloaded)`.
- [X] T008 Add `@PutMapping("/lesson-pages/{id}/presentation")` to `BE/controller/LessonPageAdminController.java`. It takes `@Valid @RequestBody UpdatePresentationRequest`, delegates to `service.updatePresentation`, and carries the Javadoc "Spec 085: sets the page's draft presentation (FLOW | SLIDE)".
- [X] T009 Add an `@ExceptionHandler(HttpMessageNotReadableException.class)` to `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java` returning **400** `{"error":"VALIDATION_ERROR","message":"El cuerpo de la petición no es válido."}` (same body shape as the bean-validation handler). There is none today, so an unknown enum value (`{"presentation":"GRID"}`) would otherwise get Spring's default error body. This changes the error body of malformed JSON on **every** endpoint (the status stays 400): run the full `./gradlew test` in CI and note the change in CLAUDE.md's "Error responses" line (T043).
- [X] T010 Create `BT/PagePresentationIntegrationTest.java`, modelled on `BT/PageVocabularyIntegrationTest.java` and reusing `BT/PagePublishing.java` helpers. It must cover:
  - a new page reads `FLOW` in admin, preview and public;
  - a `PUT` to `SLIDE` returns the admin response with `presentation: SLIDE` and status `CHANGED` on a published page (and `DRAFT` stays `DRAFT`);
  - a `PUT` with the same value leaves a `PUBLISHED` page `PUBLISHED`;
  - the public lesson keeps `FLOW` until publish, then reads `SLIDE`; preview shows the draft;
  - discard restores the published value;
  - a theory lesson page with `SLIDE` → 422 `VALIDATION_ERROR` and unchanged, while `FLOW` → 200;
  - `{"presentation":"GRID"}` and `{}` → 400;
  - anonymous → 401, STUDENT → 403, unknown id → 404 `LESSON_PAGE_NOT_FOUND`.
- [X] T011 [P] Where `BT/PageDraftPublishIntegrationTest.java` or `BT/LessonPageIntegrationTest.java` assert whole page JSON shapes, add the `presentation` field (`"FLOW"`) so they keep passing.

### Front end: shared types, API and fit maths

- [X] T012 [P] In `FE/lib/lessonPages.ts`:
  - add `export type PagePresentation = "FLOW" | "SLIDE"`;
  - add `presentation: PagePresentation` to the public `LessonPage`, the admin `AdminLessonPage` and the preview type;
  - add `setPagePresentation(pageId, presentation): Promise<AdminLessonPage>`, a `PUT /api/v1/admin/lesson-pages/{id}/presentation` with `credentials: "include"`, error handling as in the file's other calls.
- [X] T013 [P] Create `FE/lib/slide.ts`, exactly per contracts/ui.md:
  - the constants `SLIDE_WIDTH` 1280, `SLIDE_HEIGHT` 720, `SLIDE_PADDING` 20, `SLIDE_CONTENT_WIDTH` 1240, `SLIDE_CONTENT_HEIGHT` 680, `SLIDE_MIN_SCALE` 0.6, `SLIDE_WARN_SHRINK` 0.5 and `SLIDE_IMAGE_MAX_HEIGHT` 252;
  - the pure functions `stageScale`, `contentShrink`, `fitsAsSlide` and `fitLevel`, each with a doc comment citing the FR it implements (FR-006, FR-009, FR-012, FR-018).
- [X] T014 [P] Create `FE/components/lessons/SlideScaleContext.tsx`:
  - `SlideScaleContext` with the default `{ inSlide: false, scale: 1 }`;
  - a `useSlideScale()` hook;
  - a doc comment explaining that consumers behave exactly as before outside a slide.
- [X] T015 Create `FE/components/lessons/SlideStage.tsx` per contracts/ui.md and research R5/R7. The props are `active`, `onFit`, `className` and `children`. It ALWAYS renders the same tree: `div` slot → `div` frame (the card look: `rounded-lg border bg-card`) → `div` canvas → `div` content → children.
  - **Active**:
    - The slot fills its parent (`h-full w-full min-h-0`, relative, `overflow-hidden`). A `ResizeObserver` on the slot computes `scale = stageScale(w, h)`.
    - The frame is sized `1280·scale × 720·scale`, centred with absolute positioning, and holds the canvas at `width:1280px; height:720px; transform: scale(scale); transform-origin: top left`, with padding matching the page card (`p-5`).
    - A second `ResizeObserver` on the content (laid out at `SLIDE_CONTENT_WIDTH`, 1240 px) computes `shrink = contentShrink(contentHeight)` against `SLIDE_CONTENT_HEIGHT` (680 px). The content gets `transform: scale(shrink); transform-origin: top center`; it is top-aligned (clarification Q5).
    - No CSS transitions. `onFit({scale, shrink})` is called after each change.
    - It provides `SlideScaleContext` `{ inSlide: true, scale: scale*shrink }`.
  - **Inactive**: no inline sizes or transforms, and the frame keeps today's card classes (`mt-3 rounded-lg border bg-card p-5`), so it is pixel-identical to the current scrolling card. The context keeps its default.
  - **Without `ResizeObserver`** (R14): always behave as inactive.
  - **Accessibility**: keep the existing `aria-live="polite"` on the card section.

**Checkpoint**: `./gradlew build` and `npm run lint && npm run build` pass. `PUT …/presentation` works with curl or the browser devtools.

---

## Phase 3: User Story 1 - Learner sees a slide page without scrolling (Priority: P1) 🎯 MVP

**Goal**: A published `SLIDE` page is shown as a scaled 16:9 slide between the title line and the bottom bar, with every block and activity working and no scroll.

**Independent Test**: Set a published page to `SLIDE` with `PUT …/presentation` and publish it. Then run quickstart checks 6, 7, 9 and 11 at 1366×768, 1920×1080 and 1024×768 (landscape tablet size).

- [X] T016 [P] [US1] Create `SLIDE_VOCABULARY_GRID` in `FE/components/lessons/VocabularySection.tsx` (next to `LESSON_VOCABULARY_GRID`): `xl:grid xl:grid-cols-[minmax(14rem,1fr)_minmax(0,calc(1280px+3rem))_minmax(14rem,1fr)] xl:items-start`. Give it a doc comment saying it is only for slide pages (research R8, clarification R2-Q1).
- [X] T017 [P] [US1] In `FE/components/lessons/ImageBlockView.tsx`, read `useSlideScale()`. Inside a slide, replace `max-h-[35vh]` with an inline `maxHeight: SLIDE_IMAGE_MAX_HEIGHT` (research R11); outside a slide, keep the current classes unchanged. Update the comment.
- [X] T018 [P] [US1] In `FE/components/lessons/LinkedDragDropContext.tsx`, read `useSlideScale()` and render the `<DragOverlay>` through `createPortal(…, document.body)`, guarded for SSR (render it only after mount). Inside a slide (`inSlide`), wrap the overlay content in a `div` with `transform: scale(scale); transform-origin: top left` (research R9). Outside a slide the visual result must be unchanged. Add a comment explaining why: a `fixed` overlay inside a transformed ancestor is mispositioned.
- [X] T019 [US1] In `FE/routes/lecciones.$lessonId.tsx`, compute `isSlide = !isTheory && page?.presentation === "SLIDE"`. When `isSlide` (research R8):
  - use `SLIDE_VOCABULARY_GRID` for the outer grid **only when the course outline or the vocabulary is shown** (`showOutline || hasVocabulary`); otherwise use no grid and let the centre column take the full width up to `max-w-[calc(1280px+3rem)]`, centred (FR-006: "the whole window width when there are none"). The choice depends only on data, never on the slide/scroll mode, so `useSlideFit` stays stable;
  - make the centre column `flex h-dvh flex-col` with max width `max-w-[calc(1280px+3rem)]` instead of `max-w-4xl`, keeping the title line and page pills at the top (`shrink-0`, wrapped in an element with a `ref` for later measuring);
  - render the page through `<SlideStage active className="flex-1 min-h-0 mt-3">` wrapping the card's inner content (title `h2`, description, `BlockRenderer`, inline `VocabularySection`);
  - for `FLOW` pages, wrap the same inner content in `<SlideStage active={false}>` so the element tree is identical (R7), and check that it renders exactly like today's `section`.
- [X] T020 [US1] In `FE/routes/lecciones.$lessonId.tsx`, change `BottomBar` to take a `slide` prop. On slide pages it is a normal last flex child (`shrink-0`, no `sticky`, no `mt-4`), and it is ALWAYS rendered on slide pages, including for signed-out visitors and single-page lessons, so the slot height is stable and the vocabulary toggle (US4) has a home. Keep the current `sticky` behaviour for `FLOW` pages. After "Continuar", `window.scrollTo({top:0})` stays harmless. On slide pages, `SignInToSaveNote` is rendered **inside** the bottom bar (small text, right-aligned beside the navigation buttons, wrapping under them on narrow widths) instead of after it, so nothing follows the bar and the `h-dvh` column never overflows (FR-007). On `FLOW` pages it stays where it is today.
- [ ] T021 [US1] Browser-verify with quickstart checks 6, 7, 9, 11, 19 and 20. Confirm:
  - there is no page scrollbar on slide pages at 1366×768, 1920×1080 (slide ≥ 1024 px wide, SC-008) and 2560×1440 (capped at 1280×720, centred);
  - the drag chip follows the pointer at about 0.6, 1.0 and 1.5 browser zoom;
  - flip cards, audio, matching and Continuar gating work;
  - existing `FLOW` pages are unchanged;
  - re-fit speed (SC-003): with the Performance panel recording, drag the window edge for ~2 s; every ResizeObserver → style update completes within the same frame (no task > 100 ms, no visible lag of the slide behind the window edge).
  Take screenshots.

**Checkpoint**: Learners see slide pages correctly. Pages can only be switched through the API until US2 is done.

---

## Phase 4: User Story 2 - Teacher switches a page to slide layout in the builder (Priority: P1)

**Goal**: The builder has the Desplazamiento/Diapositiva switch, a live slide preview with a fit indicator, slide-aware Vista previa and the Páginas badge.

**Independent Test**: Run quickstart checks 2–4, 14, 15 and 16.

- [X] T022 [P] [US2] Add the Spanish builder strings under `pagePresentation` in `FE/i18n/locales/es.ts`:
  - `label` "Presentación", `flow` "Desplazamiento", `slide` "Diapositiva"
  - `saveError` "No se pudo cambiar la presentación."
  - `previewHeading` "Vista de la diapositiva"
  - `fits` "El contenido cabe en la diapositiva."
  - `shrunk` "Demasiado contenido: los alumnos lo verán al {{percent}} %."
  - `farTooTall` "Mucho contenido: los alumnos lo verán al {{percent}} %. Acorta la página o usa Desplazamiento."
  - `badge` "Diapositiva"

  Add the same keys with Romanian and English text in `FE/i18n/locales/ro.ts` and `FE/i18n/locales/en.ts` (es.ts types `t()`).
- [X] T023 [P] [US2] Create `FE/components/admin/lessons/PresentationSwitch.tsx`, a Shadcn `ToggleGroup type="single"` with two items (`FLOW` / `SLIDE`, labels from T022, `aria-label` `pagePresentation.label`) and props `{ pageId, value, onSaved }`:
  - it is optimistic: it shows the new value at once, calls `setPagePresentation`, and calls `onSaved(page)` on success;
  - on failure it reverts and shows `saveError` in a small `text-destructive` line;
  - it is disabled while a save is in flight, and ignores clicks that would empty the selection.
- [X] T024 [P] [US2] Create `FE/components/admin/lessons/SlideFitIndicator.tsx` with props `{ shrink }`. It uses `fitLevel(shrink)` and shows:
  - `fits` with a green check icon,
  - `shrunk` with an amber warning icon and `percent = Math.round(shrink*100)`,
  - `farTooTall` in a stronger destructive style.
  It has `role="status"`.
- [X] T025 [P] [US2] Create `FE/components/admin/lessons/PresentationBadge.tsx`, a small outline Shadcn `Badge` reading `pagePresentation.badge`, used only for `SLIDE`.
- [X] T026 [US2] Create `FE/components/admin/lessons/SlidePreviewPanel.tsx` with props `{ pageId, refreshKey }`:
  - it fetches `getLessonPagePreview(pageId)` on mount and whenever `refreshKey` changes, keeping the old preview visible while it reloads;
  - it renders a heading (`previewHeading`) and a fixed 16:9 box (`aspect-video w-full`) containing `<PageAudioProvider><SlideStage active onFit={…}>` with the title, description and `<BlockRenderer blocks localChecks />`;
  - it renders `SlideFitIndicator` with the reported `shrink`;
  - load errors show a muted line and never block the builder.
- [X] T027 [US2] In `FE/components/admin/lessons/PublishBar.tsx`, add an optional `presentationSwitch?: ReactNode` prop rendered at the start of the actions row (before Vista previa), so the switch sits next to Publicar (clarification Q4).
- [X] T028 [US2] In `FE/routes/panel_.paginas.$pageId.tsx`:
  - add `const [previewKey, setPreviewKey] = useState(0)` and bump it after every successful save: in `refreshStatus` (block saves), in `PageDetailsForm`'s `onSaved`, in `VocabularyEditor`'s `onSaved`, after the switch's `onSaved` and after discard;
  - pass `<PresentationSwitch>` to `PublishBar` only when `page.lessonKind !== "THEORY"`; its `onSaved` updates `presentation`, `status` and `publishedAt` in `page` without touching details-form edits;
  - when `page.presentation === "SLIDE"`, change the container from `max-w-3xl` to a wider layout `xl:grid xl:grid-cols-[minmax(0,48rem)_minmax(24rem,1fr)] xl:gap-8` (max width about `max-w-7xl`): the existing column (details, blocks, vocabulary) on the left, and `<SlidePreviewPanel>` on the right in an `xl:sticky xl:top-20 xl:self-start` wrapper; below `xl` the panel renders above the block list (clarification Q3);
  - `FLOW` pages keep today's layout exactly;
  - the switch is NOT part of `dirty` (FR-017).
- [X] T029 [US2] In `FE/components/admin/lessons/LessonPagesDialog.tsx`, render `<PresentationBadge />` next to `<PageStatusBadge>` when `page.presentation === "SLIDE"` (FR-020).
- [X] T030 [US2] In `FE/routes/__root.tsx`, extend the full-page selector (currently `pathname.startsWith("/lecciones/")`) to also match `/panel/vista-previa/`, so the preview has no site header or footer (research R13). Update the comment.
- [X] T031 [US2] In `FE/routes/panel_.vista-previa.$pageId.tsx`, when `preview.presentation === "SLIDE"`, render the learner shell:
  - `SLIDE_VOCABULARY_GRID` and the `flex h-dvh flex-col` centre column;
  - top chrome: the amber preview banner made slim (`py-1.5`), and the lesson title line with the mute toggle;
  - `<SlideStage active className="flex-1 min-h-0">` with title, description and `BlockRenderer localChecks`;
  - a bottom bar (always present, US4 adds the vocabulary toggle to it).
  `FLOW` previews keep their current markup, wrapped in `<SlideStage active={false}>` for the same element tree.
- [X] T032 [US2] Browser-verify quickstart checks 2, 3, 4, 14, 15 and 16:
  - the switch saves without Guardar and sets the status, and the preview sits beside the list at ≥ 1280 px and above it narrower;
  - the indicator updates after saves;
  - Vista previa matches the learner page at the same window size;
  - discard restores the published value;
  - the badge shows in the Páginas dialog.

**Checkpoint**: The whole teacher-to-learner flow works on normal-sized screens.

---

## Phase 5: User Story 3 - Too much content still shows completely (Priority: P2)

**Goal**: Overfull slides shrink for learners with nothing clipped, and the builder warns with the right level.

**Independent Test**: Run quickstart check 13, plus an activity whose explanation appears after the check on an almost-full slide.

- [X] T033 [US3] In `FE/components/lessons/SlideStage.tsx`, make sure the content `ResizeObserver` also re-fits when images finish loading and when activity feedback or explanations appear. Measure `scrollHeight` of the unscaled content element, not its transformed rect. Make sure the frame never clips content (`overflow` hidden only on the slot, content always ≤ the canvas after shrink). Add a short comment linking FR-009.
- [ ] T034 [US3] Browser-verify quickstart check 13 and US3 scenarios 1–3:
  - an about 1.5-slide page shows everything at about 66 %;
  - on an almost-full slide, the explanation appearing after a right answer re-fits so it is visible;
  - a page needing < 50 % shows the `farTooTall` warning in the builder, and learners still see all of it.

---

## Phase 6: User Story 4 - Phones and the vocabulary keep working (Priority: P2)

**Goal**: The 60 % fallback to scrolling keeps state. Below `xl` the vocabulary lives in a bottom-bar sheet; from `xl` up, the side columns are unchanged.

**Independent Test**: Run quickstart checks 8, 10 and 12.

- [X] T035 [P] [US4] Add learner strings to all three locale files `FE/i18n/locales/{es,ro,en}.ts` under `lessonView`: `vocabularySheetTitle` ("Vocabulario" / "Vocabular" / "Vocabulary") and `vocabularySheetClose` ("Cerrar" / "Închide" / "Close"). Reuse the existing "Vocabulario (N)" count key for the button.
- [X] T036 [P] [US4] Create `FE/lib/useSlideFit.ts` per contracts/ui.md: `useSlideFit(enabled, { column, top, bottom })`.
  - It returns `false` until it has measured, when `!enabled`, and when `ResizeObserver` is missing.
  - Otherwise it returns `fitsAsSlide(column.clientWidth − horizontal padding, window.innerHeight − top.offsetHeight − bottom.offsetHeight − vertical gaps)`.
  - It re-evaluates in `useLayoutEffect` and on `resize` / `orientationchange` and `ResizeObserver` of the three elements.
  - It documents that every input exists in both modes, so it cannot oscillate (research R6).
- [X] T037 [P] [US4] Create `FE/components/lessons/VocabularySheetToggle.tsx` with props `{ words, className? }`.
  - It renders nothing for `[]`.
  - Otherwise it shows an outline `Button` "Vocabulario (N)" that opens a Shadcn `Sheet side="bottom"`. The sheet has a title (`vocabularySheetTitle`), `max-h-[70dvh]` with internal scroll, and the existing `VocabularyWordRow` list. The Sheet supplies Escape, outside click, close button (`vocabularySheetClose`), focus trap and focus return.
  - It starts closed (it is mounted inside the `key={page.id}` subtree).
- [X] T038 [US4] In `FE/routes/lecciones.$lessonId.tsx`:
  - replace `isSlide` with `slideActive = useSlideFit(isSlide, refs)` for everything that changes the look (`h-dvh` column, `SlideStage active`, non-sticky bottom bar), using refs on the centre column, top chrome and bottom bar;
  - when `isSlide && !slideActive`, render exactly the scrolling page (wider grid kept, card content centred at `max-w-4xl`), with the SAME element tree so activity state survives the switch (FR-012, R7);
  - hide the inline `VocabularySection` when `slideActive` (add `hidden` to its className, do not unmount it);
  - render `<VocabularySheetToggle words={vocabulary} className="xl:hidden" />` at the right of the bottom bar when `slideActive`;
  - keep `VocabularyAside` in column 3 from `xl` up.
- [X] T039 [US4] Apply the same `useSlideFit` logic, inline-vocabulary hiding and `VocabularySheetToggle` to the slide branch of `FE/routes/panel_.vista-previa.$pageId.tsx`, so the preview falls back below 60 % like the learner page (FR-019).
- [X] T040 [US4] Browser-verify quickstart checks 8, 10 and 12:
  - at 375×812 and 812×375 the page scrolls with normal-size text;
  - at 1024×768 the slide shows and the vocabulary sheet opens and closes by toggle, close button, Escape and outside tap, with focus returning to the toggle;
  - resizing across the threshold mid-activity keeps placed items and typed text;
  - at 1440×900 the aside and outline stay in the side columns.

---

## Phase 7: User Story 5 - Theory lessons stay scrolling (Priority: P3)

**Goal**: Theory lessons never offer or accept the slide presentation.

**Independent Test**: Run quickstart check 17.

- [X] T041 [US5] Confirm `FE/routes/lecciones.$lessonId.tsx` computes `isSlide` with `!isTheory`, so a theory lesson renders as today even if its data says `SLIDE`. Confirm `FE/routes/panel_.paginas.$pageId.tsx` hides `PresentationSwitch` for `lessonKind === "THEORY"`. Both come from T019/T028; fix them if they are missing.
- [ ] T042 [US5] Browser- and API-verify quickstart check 17: there is no switch on a theory page, and `PUT …/presentation {"presentation":"SLIDE"}` → 422 with the Spanish message. This is also covered in CI by T010.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T043 [P] Update `CLAUDE.md`:
  - add a **Slide pages** bullet to "Key implementation notes › Back end" (after **Page vocabulary**) covering:
    - the `presentation` / `published_presentation` pair (V63) and why it isn't called "layout";
    - the endpoint, the theory → 422 rule, and that publish/discard copy it;
    - `SlideStage` (1280×720 canvas, CSS transform, same tree active/inactive);
    - the 60 % fallback (`useSlideFit`), the content shrink and the builder fit indicator;
    - `SlideScaleContext` (image cap, portaled DragOverlay), the bottom-bar vocabulary sheet below `xl`, and Vista previa without the site header;
  - mention slide pages in the `/lecciones/{id}` and `/panel` rows of "Current pages";
  - extend the "Error responses" bullet: malformed or unreadable JSON bodies → 400 `VALIDATION_ERROR` (T009).
- [X] T044 [P] Rename the misleading "spec 085" reference in the course-outline comment of `FE/routes/lecciones.$lessonId.tsx` to the spec that introduced the outline (078), since 085 now names this feature.
- [X] T045 Run `cd front-end && npm run lint && npm run format`, then `npm run build`, and `cd back-end && ./gradlew build`. Fix any findings.
- [ ] T046 Run the full quickstart (checks 1–20) once more end to end, including reduced motion (check 18) and keyboard-only navigation (check 19). Take before/after screenshots of an unchanged `FLOW` page to confirm SC-006.

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2**: T001 is needed by T004/T010. Within Phase 2, the back end (T002–T011) and the front end (T012–T015) are independent of each other. T015 needs T013 and T014.
- **Phase 2 → stories**: every story needs Phase 2.

### Story order

| Story | Depends on | Notes |
|-------|-----------|-------|
| US1 (P1) | Phase 2 | MVP: learner slides, switched through the API |
| US2 (P1) | Phase 2; T031 reuses the US1 shell pattern from T019/T020 | The builder can start in parallel with US1 (T022–T029 don't touch US1 files) |
| US3 (P2) | US1 (T019) and US2 (T024/T026) for the full check | Small: hardening `SlideStage` plus verification |
| US4 (P2) | US1 (T019/T020); T039 needs T031 | Adds the 60 % gate and the vocabulary sheet |
| US5 (P3) | US1 and US2 | Verification only, unless something is missing |

Within a story, tasks touching the same file are sequential (T019 → T020 → T038 in `lecciones.$lessonId.tsx`; T031 → T039 in the preview route; T015 → T033 in `SlideStage.tsx`).

## Parallel Examples

- **Phase 2**: T002, T005, T006 (back-end files) alongside T012, T013, T014 (front-end files); then T015 once T013 and T014 are done.
- **US1**: T016, T017 and T018 in parallel, then T019 → T020.
- **US2**: T022, T023, T024 and T025 in parallel, then T026 → T027 → T028; T029 and T030 in parallel with T028.
- **US4**: T035, T036 and T037 in parallel, then T038 → T039.

## Implementation Strategy

1. **MVP**: Phase 1 + Phase 2 + US1. Learners get slides for pages switched through the API, which is enough to judge the look on real screens.
2. **+ US2**: Paula can use the feature without the API. This is the first shippable increment.
3. **+ US3 and US4**: robustness on overfull pages and small screens, plus the vocabulary on tablets. Ship together with US2 if possible, because without US4 a slide page on a phone would be shown as a tiny slide.
4. **+ US5 and Polish**: verification, CLAUDE.md, final lint and build.

Commit advice: US1 alone leaves slide pages unusable on phones (no 60 % fallback yet), so ship US1, US2 and US4 together and use the earlier milestones only for local trying.
