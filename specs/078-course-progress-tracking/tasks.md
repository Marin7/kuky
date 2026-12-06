---

description: "Task list for Course Progress Tracking"
---

# Tasks: Course Progress Tracking

**Input**: Design documents from `/specs/078-course-progress-tracking/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: One back-end integration test class (`ProgressIntegrationTest`) is included because the plan lists it (research R10). Like every integration test here, it runs in CI against Postgres and is skipped locally. There is no front-end test suite, so the front-end is verified in the browser per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root.
- `P` = `back-end/src/main/java/com/kuky/backend/progress`
- `L` = `back-end/src/main/java/com/kuky/backend/lessons`
- `TP` = `back-end/src/test/java/com/kuky/backend/progress`
- `FE` = `front-end/src`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 Continuar records completion · US2 Continuar gated by activities · US3 course page progress · US4 revisiting completed pages · US5 lesson/page progress marks

---

## Phase 1: Setup

- [X] T001 Add `back-end/src/main/resources/db/migration/V57__lesson_page_completions.sql`: `CREATE TABLE lesson_page_completions (user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_page_id UUID NOT NULL REFERENCES lesson_pages(id) ON DELETE CASCADE, completed_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (user_id, lesson_page_id))` plus `CREATE INDEX lesson_page_completions_page_idx ON lesson_page_completions (lesson_page_id)` (see [data-model.md](data-model.md))
- [X] T002 [P] Add the `progress.*` and lesson-view Continuar strings to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts` (same keys in all three). Keys: `lessonView.continue` ("Continuar"), `lessonView.continueBlocked` ("Completa las actividades de esta página para continuar"), `lessonView.completed` ("Completada"), `lessonView.signInToSave` ("Inicia sesión para guardar tu progreso"), `lessonView.saveFailed` ("No se pudo guardar tu progreso. Inténtalo de nuevo."), `lessonView.sessionExpired` ("Tu sesión ha caducado. Inicia sesión de nuevo para guardar tu progreso."), `lessonView.pageCompleted` (aria label "Página {{n}} completada"), `progress.pages` ("{{completed}} de {{total}} páginas"), `progress.completed` ("Completado"), `progress.noContent` ("Sin contenido todavía"), `progress.courseTitle` ("Tu progreso")

---

## Phase 2: Foundational (blocks all user stories)

- [X] T003 Create `P/repository/ProgressRepository.java` (`@Repository`, `NamedParameterJdbcTemplate`). Resolve the user inside every query as `(SELECT id FROM users WHERE email = :email)`, never as a separate parameter from a client. Methods:
  - `Instant markCompleted(String email, UUID pageId)`: `INSERT … ON CONFLICT (user_id, lesson_page_id) DO NOTHING`, then `SELECT completed_at` for that pair (research R2).
  - `List<UnitCount> countByUnit(String email, String courseId)`: every unit of the course in `display_order`, with `COUNT(lp.id)` total and `COUNT(c.lesson_page_id)` completed via `units LEFT JOIN lessons LEFT JOIN lesson_pages lp LEFT JOIN lesson_page_completions c ON c.lesson_page_id = lp.id AND c.user_id = (…)`, grouped by unit.
  - `List<LessonCount> countByLesson(String email, UUID unitId)`: the same per lesson of a unit.
  - `List<UUID> completedPageIds(String email, UUID lessonId)`: in page `display_order`.
- [X] T004 [P] Create the DTO records in `P/dto/`:
  - `PageCompletionResponse(UUID pageId, Instant completedAt)`
  - `CourseProgressResponse(String courseId, int completedPages, int totalPages, List<UnitProgress> units)` with nested `UnitProgress(UUID unitId, int completedPages, int totalPages)`
  - `UnitProgressResponse(UUID unitId, int completedPages, int totalPages, List<LessonProgress> lessons)` with nested `LessonProgress(UUID lessonId, int completedPages, int totalPages)`
  - `LessonProgressResponse(UUID lessonId, List<UUID> completedPageIds)`

  JSON shapes are exactly those in [contracts/api.md](contracts/api.md).
- [X] T005 Create `P/service/ProgressService.java`. It checks existence with the existing repositories and exceptions: `CourseRepository.findById` → `CourseNotFoundException`, `UnitRepository.findById` → `UnitNotFoundException`, `LessonRepository.findById` → `LessonNotFoundException`, `LessonPageRepository.findById` → `LessonPageNotFoundException`. It then calls `ProgressRepository` and sums unit/lesson counts into the course/unit totals. Depends on T003, T004.
- [X] T006 Create `P/controller/ProgressController.java` at `@RequestMapping("/api/v1/me/progress")`:
  - `PUT /pages/{pageId}`
  - `GET /courses/{courseId}`
  - `GET /units/{unitId}`
  - `GET /lessons/{lessonId}`

  The account always comes from `@AuthenticationPrincipal String email`, as in `preferences/controller/EmailPreferencesController.java`. Javadoc states the own-account rule. Path UUIDs are taken as `String` and parsed leniently: invalid → the matching `*NotFoundException`. `SecurityConfig` needs no change, because `/api/v1/me/**` is already `authenticated()`. Depends on T005.
- [X] T007 [P] Create `FE/lib/progress.ts`: types matching [contracts/api.md](contracts/api.md) and `markPageCompleted(pageId)`, `getCourseProgress(courseId)`, `getUnitProgress(unitId)`, `getLessonProgress(lessonId)`, all with `credentials: 'include'`. Follow the `apiCall` pattern of `FE/lib/lessons.ts`, and make errors carry the HTTP status so callers can tell 401 apart.
- [X] T008 [P] Create `FE/components/progress/ProgressBar.tsx`: props `{completed, total, size?: "sm" | "md"}`. It renders nothing when `total === 0`; otherwise the Shadcn `Progress` (`FE/components/ui/progress.tsx`) with an accessible label, the text `progress.pages`, and a check icon + `progress.completed` when `completed === total`.

**Checkpoint**: The endpoints answer per the contract, and the client helpers and bar exist.

---

## Phase 3: User Story 1 - Complete a lesson page with "Continuar" (Priority: P1) 🎯 MVP

**Goal**: Signed-in learners record a page as completed with **Continuar** and move on (next page → next non-empty lesson → unit page). Signed-out visitors keep today's navigation plus a sign-in note.

**Independent Test**: Quickstart scenarios 1, 2, 5, 10, 13, 14.

### Tests for User Story 1

- [X] T009 [P] [US1] Create `TP/ProgressIntegrationTest.java`, modelled on `back-end/src/test/java/com/kuky/backend/lessons/ActivityBlockIntegrationTest.java` for setup and sign-in. Cases:
  - PUT returns 200 with `completedAt`; a second PUT returns the same `completedAt`.
  - Unknown or malformed page id → 404 `LESSON_PAGE_NOT_FOUND`.
  - Signed out → 401 `UNAUTHENTICATED`.
  - User B's lesson progress does not include user A's pages.
  - Deleting the page, the lesson or the user removes the completion rows.
  - `GET /api/v1/lessons/{id}` `lesson.nextLessonId` is the next lesson with pages, skips empty lessons, and is `null` after the last one.

### Implementation for User Story 1

- [X] T010 [P] [US1] In `L/repository/LessonRepository.java`, add `Optional<UUID> findNextNonEmptyLessonId(UUID unitId, int displayOrder)`: the first lesson of the unit with `display_order > :displayOrder` and `EXISTS (SELECT 1 FROM lesson_pages WHERE lesson_id = l.id)`, ordered by `display_order`, `LIMIT 1` (research R7).
- [X] T011 [US1] Add `UUID nextLessonId` (last component) to `LessonInfo` in `L/dto/LessonViewResponse.java`, and fill it in `L/service/LessonPageService.java` `getLessonView` via T010 (`null` when empty). Update every other constructor call of `LessonInfo` (grep the code and tests). Depends on T010.
- [X] T012 [P] [US1] Add `nextLessonId: string | null` to the lesson-view `lesson` type in `FE/lib/lessonPages.ts`.
- [X] T013 [US1] Create `FE/components/lessons/ContinueBar.tsx`. Props: `{canContinue: boolean, blockedReason?: string, onContinue: () => Promise<void>}`. It renders the primary **Continuar** button (with `ChevronRight`), disabled while `!canContinue` or while saving. When disabled it shows the `blockedReason` text linked with `aria-describedby`. On error it shows `lessonView.sessionExpired` for 401 and `lessonView.saveFailed` otherwise, and the user stays on the page. Depends on T002, T007.
- [X] T013a [P] [US1] Create `FE/components/lessons/SignInToSaveNote.tsx`: muted text `lessonView.signInToSave` with a link to `/cuenta`. Depends on T002.
- [X] T014 [US1] Update `FE/routes/lecciones.$lessonId.tsx`:
  - Load `getMe()` in a `useEffect` (signed-in / signed-out / unknown).
  - Signed in: keep the previous button and render `ContinueBar` in place of the next button, on every page including the last page and theory lessons (where there is no previous/next bar today). `onContinue` calls `markPageCompleted(page.id)`, then navigates to page `current+1`, else `/lecciones/{nextLessonId}`, else `/unidades/{unitId}`.
  - Signed out: today's bar unchanged, plus `<SignInToSaveNote />`.
  - Unknown (`getMe()` not answered yet): the previous button only. Show neither **Continuar**, nor the next button, nor the note, so nothing flashes.
  - For this story, `canContinue = true`; gating comes in US2.

  Depends on T011, T012, T013, T013a.

**Checkpoint**: Completions are stored and navigation works; MVP done.

---

## Phase 4: User Story 2 - "Continuar" waits until the page's activities are done (Priority: P1)

**Goal**: **Continuar** is disabled, with a reason shown, until every activity shown on the page is done (right answer, or revealed for fill-in and matching). It unlocks without a reload.

**Independent Test**: Quickstart scenarios 3, 4, 9.

- [X] T015 [P] [US2] Create `FE/lib/pageProgress.ts`: `ACTIVITY_BLOCK_TYPES = ["ACTIVITY","FILL_ANSWER","MULTI_BLANK","MATCHING","DRAG_DROP_LINKED"]` and `requiredActivityIds(blocks: PageBlock[]): string[]`, which returns the top-level blocks of those types (the public lesson already omits non-playable ones; activities never sit in groups).
- [X] T016 [P] [US2] Create `FE/components/lessons/PageCompletionContext.tsx`:
  - `PageCompletionProvider({onDoneChange})`, which keeps a `Set` of done activity ids.
  - `useReportActivityDone(activityId, done)`, an effect that adds the id once `done` is true. It never removes the id: a reached completion stays for the visit.
  - `useDoneActivityIds()`.
  - Outside a provider, the hooks are no-ops, so the builder previews keep working unchanged.
- [X] T017 [US2] Report completion from the five activity views with `useReportActivityDone(block.id, done)`. Depends on T016.
  - `FE/components/lessons/ActivityBlockView.tsx`: status `correct`.
  - `FillAnswerBlockView.tsx`: `correct` or `revealed`; reuse the provider's existing `done`.
  - `MultiBlankBlockView.tsx`: `correct`.
  - `MatchingBlockView.tsx`: `correct` or `revealed`.
  - `LinkedDragDropBlockView.tsx`: `correct`.
- [X] T018 [US2] In `FE/routes/lecciones.$lessonId.tsx`:
  - Wrap the page content (regular and theory) in `PageCompletionProvider`, with the section (including `BlockRenderer`) keyed by `page.id`, so every page change remounts its activities fresh (research R8).
  - Compute `canContinue = requiredActivityIds(page.blocks ?? []).every(id => doneIds.has(id))` and pass `blockedReason = t("lessonView.continueBlocked")` to `ContinueBar`.
  - Page-number and previous navigation stay enabled.

  Depends on T014, T015, T016, T017.

**Checkpoint**: Gating works on every activity type; non-playable activities never block.

---

## Phase 5: User Story 3 - See unit progress on the course page (Priority: P2)

**Goal**: For signed-in learners, the course page header shows course progress, and each unit card shows its progress bar or no content.

**Independent Test**: Quickstart scenarios 7, 11, 12.

- [X] T019 [P] [US3] Extend `TP/ProgressIntegrationTest.java` with count cases:
  - A course with an empty unit (in the list with `totalPages: 0`), plus per-unit and course totals.
  - Adding a page raises the total; deleting one lowers it.
  - Moving a lesson to another unit moves its completed count.
  - Unknown course → 404 `COURSE_NOT_FOUND`, unknown unit → 404 `UNIT_NOT_FOUND`.
- [X] T020 [US3] Update `FE/routes/cursos_.$courseId.tsx`:
  - After `getMe()` in `useEffect` succeeds, load `getCourseProgress(courseId)`.
  - Under the course title, render a `progress.courseTitle` header with `ProgressBar` (course `completedPages/totalPages`).
  - On each unit card, render `ProgressBar size="sm"` from the matching unit entry, or `progress.noContent` when its `totalPages === 0`.
  - Signed out, or the request fails: render the page exactly as today (FR-022).

  Depends on T007, T008.

**Checkpoint**: The course page shows per-unit and overall progress.

---

## Phase 6: User Story 4 - Revisit a completed page (Priority: P2)

**Goal**: A completed page shows "Completada", its activities start fresh, **Continuar** is gated again (clarification Q5), and progress never drops.

**Independent Test**: Quickstart scenario 8.

- [X] T021 [US4] In `FE/routes/lecciones.$lessonId.tsx`:
  - When signed in, load `getLessonProgress(lessonId)` into a `completedPageIds` set, and add `page.id` to it after each successful `markPageCompleted`.
  - Render `<CompletedBadge />`, created in this task as `FE/components/lessons/CompletedBadge.tsx` (small outline badge, `Check` icon, `lessonView.completed`), next to the page title (for theory lessons, next to the lesson title) when the current page is in the set.
  - Do **not** bypass gating for completed pages. Revisits rely on the `key={page.id}` remount from T018 for fresh activities.

  Depends on T018.

**Checkpoint**: Revisits behave as specified; re-clicking **Continuar** is idempotent.

---

## Phase 7: User Story 5 - See which lessons and pages are done (Priority: P3)

**Goal**: Lesson cards on the unit page show lesson progress, and page-number buttons mark completed pages.

**Independent Test**: Quickstart scenario 6, plus the page-number marks in scenario 2.

- [X] T022 [P] [US5] Update `FE/routes/unidades.$unitId.tsx`: when signed in (`getMe()` in `useEffect`), load `getUnitProgress(unitId)` and render `ProgressBar size="sm"` on each lesson card, or `progress.noContent` for lessons with `totalPages === 0`. Signed out: unchanged. Depends on T007, T008.
- [X] T023 [US5] Extract the page-number `Button` of `FE/routes/lecciones.$lessonId.tsx` into `FE/components/lessons/PageNumberButton.tsx` (props `n`, `active`, `completed`, `onClick`; keeps today's active style and aria). When `completed`, it shows a small check icon and `aria-label` `lessonView.pageCompleted`. Use it in the route with `completedPageIds`. Depends on T021.

**Checkpoint**: All stories work.

---

## Phase 8: Polish & Cross-Cutting

- [X] T024 [P] Document the feature in `CLAUDE.md`:
  - A **Course progress** bullet under *Back-end* key notes: table, cascades, `/api/v1/me/progress/**`, live counts, `nextLessonId`, and that the server does not verify activities.
  - The front-end gating mechanism (`PageCompletionContext`, `key={page.id}`).
  - Updated rows for `/cursos/{id}`, `/unidades/{id}` and `/lecciones/{id}` in *Current pages*.
- [X] T025 Run `cd back-end && ./gradlew build` and `cd front-end && npm run build && npm run lint && npm run format`; fix any failures.
- [X] T026 Verify in the browser per [quickstart.md](quickstart.md) scenarios 1–15, including the phone width (375 px) and that the course page shows its progress without visible delay (SC-005), and screenshot the course page, a gated lesson page and a completed page.

---

## Dependencies & Execution Order

- **Setup (T001–T002)**: no prerequisites.
- **Foundational (T003–T008)**: T003 needs T001 at run time; T005 needs T003 and T004; T006 needs T005. T007 and T008 are independent.
- **US1 (T009–T014)**: needs Foundational. This is the MVP.
- **US2 (T015–T018)**: needs US1's `ContinueBar` and route wiring (T014).
- **US3 (T019–T020)**: needs only Foundational, so it can run alongside US1/US2.
- **US4 (T021)**: needs US2 (T018).
- **US5 (T022–T023)**: T022 needs only Foundational; T023 needs T021.
- **Polish (T024–T026)**: after all stories.

Story order: US1 → US2 → US4 → US5 (lesson route chain); US3 and T022 in parallel with that chain.

## Parallel Examples

- **Setup/Foundational**: T002, T004, T007 and T008 together; then T003 → T005 → T006.
- **US1**: T009, T010, T012 and T013a together; then T011 → T013 → T014.
- **US2**: T015 and T016 together; then T017 → T018.
- **Across stories**: T020 (course page) and T022 (unit page) can be built while the lesson-route chain (T014 → T018 → T021 → T023) is in progress, because they touch different files.

## Implementation Strategy

1. **MVP**: Phases 1–3 (US1). Completions are stored and **Continuar** navigates; verify with quickstart 1, 2, 5, 10, 13 and 14.
2. Add US2 (gating), because the teacher's core rule depends on it; ship US1 and US2 together.
3. Add US3 (course page view) for the visible payoff, then US4 (completed badge, fresh revisits), then US5 (unit and page marks).
4. Polish: docs, builds, full browser pass.
