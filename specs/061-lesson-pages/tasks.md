---

description: "Task list for Lesson Pages"
---

# Tasks: Lesson Pages

**Input**: Design documents from `/specs/061-lesson-pages/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end integration tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres, skipped locally). No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = visitors read a lesson's pages (P1), US2 = teacher builds/edits/deletes pages (P1), US3 = pages follow their lesson (P2)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V38__lesson_pages.sql`: table `lesson_pages` (id UUID PK default `gen_random_uuid()`, lesson_id UUID NOT NULL FK to `lessons(id)` **ON DELETE CASCADE**, title VARCHAR(100) NOT NULL, description VARCHAR(300) NOT NULL DEFAULT '', display_order INT NOT NULL, created_at/updated_at TIMESTAMPTZ NOT NULL default `now()`), `CHECK (length(btrim(title)) > 0)`, index `lesson_pages_lesson_order_idx` on `(lesson_id, display_order)`; no unique constraints — per [data-model.md](data-model.md)

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create record `LessonPage(UUID id, UUID lessonId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` in `BE/lessons/model/LessonPage.java`
- [X] T003 [P] Create `LessonPageNotFoundException` ("Página no encontrada.") and `LessonPageLimitException` ("Una lección no puede tener más de 50 páginas.") in `BE/lessons/exception/`
- [X] T004 [P] Create DTO records in `BE/lessons/dto/`: `LessonPageResponse(id, title, description)` (public), `LessonPageAdminResponse(id, lessonId, title, description, position, createdAt, updatedAt)` (`position` = display_order + 1), `LessonPageRequest(@NotBlank @Size(max=100) title, @Size(max=300) description)` (null description treated as empty), `LessonViewResponse(LessonInfo lesson, List<LessonPageResponse> pages)` with nested `LessonInfo(id, title, description, unitId, unitTitle, courseId, courseName)`
- [X] T005 Register handlers in `BE/config/GlobalExceptionHandler.java`: `LessonPageNotFoundException` -> 404 `LESSON_PAGE_NOT_FOUND`; `LessonPageLimitException` -> 409 `LESSON_PAGE_LIMIT_REACHED` (depends on T003)
- [X] T006 Add `lockLesson(UUID lessonId)` (`SELECT id FROM lessons WHERE id = :id FOR UPDATE`) to `BE/lessons/repository/LessonRepository.java`
- [X] T007 Create `BE/lessons/repository/LessonPageRepository.java` (NamedParameterJdbcTemplate, `RowMapper<LessonPage>`): `findByLesson(lessonId)` ordered by `display_order`, `findById(id)`, `countByLesson(lessonId)`, `insert(lessonId, title, description, displayOrder)` (`RETURNING *`), `updateText(id, title, description)` (sets `updated_at = now()`), `setOrder(id, displayOrder)`, `deleteById(id)` (depends on T002)
- [X] T008 Create `BE/lessons/service/LessonPageService.java` skeleton (class-level `@Transactional`; constructor with `LessonPageRepository`, `LessonRepository`, `UnitRepository`, `CourseRepository`; private `toAdmin` mapper and `compact(lessonId)` that rewrites positions to 0..n-1 in current order) (depends on T004, T006, T007)
- [X] T009 Add public matcher `.requestMatchers(HttpMethod.GET, "/api/v1/lessons/*").permitAll()` next to the existing `/api/v1/units/*/lessons` rule in `BE/config/SecurityConfig.java`
- [X] T010 [P] Create `FE/lib/lessonPages.ts`: types `LessonView` (`lesson` info + `pages: {id,title,description}[]`) and `AdminLessonPage` (`id, lessonId, title, description, position, createdAt, updatedAt`), constants `LESSON_PAGE_TITLE_MAX = 100`, `LESSON_PAGE_DESCRIPTION_MAX = 300`, `LESSON_PAGE_MAX = 50`, a shared `apiCall` (copy the pattern from `FE/lib/lessons.ts`, `credentials: "include"`), and functions `getLessonView(lessonId)`, `getAdminLessonPages(lessonId)`, `createLessonPage(lessonId, input)`, `updateLessonPage(id, input)`, `deleteLessonPage(id)` per [contracts/api.md](contracts/api.md)

**Checkpoint**: migration, model, repository, DTOs, error handling, security rule and front-end client exist; user stories can start.

---

## Phase 3: User Story 1 - Open a lesson and read through its pages (Priority: P1)

**Goal**: A visitor opens a lesson from its unit page and steps through its pages with a position indicator, previous/next and jump-to-page; each page has its own address; empty and unknown lessons show friendly states.

**Independent Test**: With a lesson that has pages (insert via SQL or the US2 endpoints), open it from the unit page, step through all pages, reload on page N, use Back, try `?pagina=99` / `?pagina=abc`; open a lesson with no pages and an unknown id.

### Tests for User Story 1

- [X] T011 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/LessonPageIntegrationTest.java` (mirror the setup of `LessonIntegrationTest`) with public-read cases: `GET /api/v1/lessons/{id}` unauthenticated returns the lesson, unit/course names and pages in position order; a lesson with no pages returns `pages: []`; unknown id -> `404 LESSON_NOT_FOUND`

### Implementation for User Story 1

- [X] T012 [US1] Implement `getLessonView(UUID lessonId)` (`@Transactional(readOnly = true)`) in `BE/lessons/service/LessonPageService.java`: load lesson (`LessonNotFoundException` if missing), its unit and course (as `LessonService.getUnitLessons` does), and the lesson's pages mapped to `LessonPageResponse` (depends on T008)
- [X] T013 [US1] Create `BE/lessons/controller/LessonViewController.java`: `@RestController @RequestMapping("/api/v1/lessons")` with `GET /{lessonId}` returning `LessonViewResponse` (depends on T012)
- [X] T014 [P] [US1] Add i18n strings under a new `lessonView` group in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`: page indicator ("Página {{current}} de {{total}}"), previous, next, jump-to-page label, back to unit, not found, no content yet, load error
- [X] T015 [US1] Create public route `FE/routes/lecciones.$lessonId.tsx`: `createFileRoute("/lecciones/$lessonId")` with `validateSearch` accepting an optional `pagina` (parse to integer, anything else -> undefined); load via `getLessonView` in `useEffect` (SSR rule); states loading / ready / notFound (`LESSON_NOT_FOUND`) / error; empty lesson shows the "no content yet" message with link to `/unidades/{unitId}`; otherwise clamp `pagina` to `1..pages.length` (default 1) and, when the URL value differs, `navigate({ search, replace: true })`; render breadcrumb back link to the unit, lesson title, "Página X de N", the page title and (only when non-empty) its description with `break-words`; previous hidden on first page, next hidden on last, both using `navigate` so history entries are pushed; jump-to-page control (Shadcn `Select` or numbered buttons) for lessons with more than one page; no controls for a single page (depends on T010, T013, T014; `routeTree.gen.ts` regenerates automatically — never edit it)
- [X] T016 [US1] Make lesson cards on `FE/routes/unidades.$unitId.tsx` link to `/lecciones/$lessonId` (wrap the card content in a TanStack `Link` with visible focus styling) (depends on T015)

**Checkpoint**: US1 is functional — public lesson view works end to end for lessons that have pages.

---

## Phase 4: User Story 2 - Teacher builds and customizes a lesson's pages (Priority: P1)

**Goal**: From the Lecciones admin tab the teacher opens a lesson's pages, creates pages (appended, max 50), edits title/description and deletes pages; non-teachers are refused.

**Independent Test**: In `/panel` -> Lecciones, open *Páginas* on a lesson with none, create three pages, edit one, delete one, hit the 50 limit, then verify the public view reflects each change.

### Tests for User Story 2

- [X] T017 [P] [US2] Extend `LessonPageIntegrationTest` with admin cases: create appends at the end with `position` 1,2,3; empty title / title over 100 / description over 300 -> `400 VALIDATION_ERROR`; empty description accepted; edit changes text only and keeps position; delete renumbers remaining pages contiguously; unknown lesson -> `404 LESSON_NOT_FOUND`; unknown page -> `404 LESSON_PAGE_NOT_FOUND`; 51st create -> `409 LESSON_PAGE_LIMIT_REACHED`; unauthenticated -> 401 and student -> 403 on every admin endpoint

### Implementation for User Story 2

- [X] T018 [US2] Implement in `BE/lessons/service/LessonPageService.java` (each mutation: `lessons.lockLesson` first, then act): `listAdmin(lessonId)` (404 if lesson missing), `create(lessonId, req)` (trim values, empty description when null; `countByLesson >= 50` -> `LessonPageLimitException`; insert with `display_order = count`), `update(id, req)` (find page -> lock its lesson -> re-read; `updateText`), `delete(id)` (find page -> lock lesson -> `deleteById` -> `compact(lessonId)`) (depends on T006, T007, T008)
- [X] T019 [US2] Create `BE/lessons/controller/LessonPageAdminController.java` under `/api/v1/admin` (already ADMIN-only via `SecurityConfig`): `GET /lessons/{lessonId}/pages`, `POST /lessons/{lessonId}/pages` (201), `PUT /lesson-pages/{id}`, `DELETE /lesson-pages/{id}` (204), bodies validated with `@Valid` (depends on T018)
- [X] T020 [P] [US2] Add i18n strings under `admin.lessons.pages` in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`: button "Páginas", dialog title, empty state, new page, edit, delete + confirmation, field labels with character counters, required-title error, limit reached ("Máximo 50 páginas por lección"), generic load/save errors
- [X] T021 [US2] Create `FE/components/admin/lessons/LessonPagesDialog.tsx` (Shadcn `Dialog`; props `lesson: AdminLesson | null`, `onClose`): load pages with `getAdminLessonPages` when opened; list numbered pages (title + description, `break-words`) with Edit and Delete buttons; "Nueva página" form (title input maxLength 100, description textarea maxLength 300, optional, counters) shared for create/edit; disable "Nueva página" and show the limit note at 50 pages; delete uses a confirmation `AlertDialog`; map `LESSON_PAGE_LIMIT_REACHED` / `VALIDATION_ERROR` to translated messages; all calls through `FE/lib/lessonPages.ts` (depends on T010, T019, T020)
- [X] T022 [US2] Wire into `FE/components/admin/lessons/LessonsTab.tsx`: add a "Páginas" button on each lesson row that sets the selected lesson and renders `LessonPagesDialog` (depends on T021)

**Checkpoint**: US1 + US2 work together — the teacher builds pages and visitors read them.

---

## Phase 5: User Story 3 - Pages follow their lesson (Priority: P2)

**Goal**: Deleting a lesson removes its pages; moving a lesson to another unit keeps them; pre-existing lessons show the empty state.

**Independent Test**: Move a lesson with pages to another unit and confirm pages intact; delete a lesson and confirm its pages and public view are gone; open a lesson created before this feature.

### Tests for User Story 3

- [X] T023 [P] [US3] Extend `LessonPageIntegrationTest`: moving a lesson (`PUT /api/v1/admin/lessons/{id}/unit`) keeps its pages and order; deleting the lesson (`DELETE /api/v1/admin/lessons/{id}`) leaves no rows in `lesson_pages` for it and `GET /api/v1/lessons/{id}` -> 404

### Implementation for User Story 3

- [X] T024 [US3] Verify `ON DELETE CASCADE` in `V38__lesson_pages.sql` makes `LessonService.delete` / `moveToUnit` work unchanged (no code change expected); if the lesson deletion path reports a different error, fix it in `BE/lessons/service/LessonService.java`. Also confirm existing lessons need no backfill (empty state shown in the browser)

**Checkpoint**: all user stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T025 [P] Update `CLAUDE.md`: extend the **Lessons** bullet (or add a **Lesson pages** bullet) — `lesson_pages` table (`V38`), 0–50 pages, FK CASCADE, lesson-row lock (`LessonRepository.lockLesson`), public `GET /api/v1/lessons/{id}` returning lesson + all pages, admin endpoints, `/lecciones/{id}?pagina=N` route; add `/lecciones/{id}` to the pages table and mention the "Páginas" dialog in the `/panel` row
- [X] T026 Run `./gradlew build` in `back-end/` and `npm run lint && npm run build` in `front-end/`; fix any failures
- [X] T027 Verify in a running browser per [quickstart.md](quickstart.md) scenarios 1–9 (public reading, deep links and Back, clamping, admin create/edit/delete, 50 limit, move/delete lesson, authorization, 375 px mobile layout); report results with screenshots

---

## Dependencies & Execution Order

- Phase 1 -> Phase 2 -> Phases 3–5 -> Phase 6.
- **US1** needs Phase 2 only (test data via SQL until US2 exists). **US2** needs Phase 2 only and is independent of US1 on the back end; its front end touches different files. **US3** is verification of cascade/move and can run once US1/US2 endpoints exist.
- Within a story: tests -> service -> controller -> front-end (lib/i18n -> UI).
- T002/T003/T004/T010 parallel; T005/T006/T007 follow their inputs; T008 after T004/T006/T007.

### Parallel examples

- **Phase 2**: T002, T003, T004, T010 together; then T005, T006, T007.
- **US1**: T011 and T014 together while T012/T013 are built.
- **US2**: T017 and T020 together while T018/T019 are built.
- **After Phase 2**: US1 and US2 can proceed in parallel (different files, except the shared `LessonPageService.java` and `LessonPageIntegrationTest.java` — sequence those edits).

## Implementation Strategy

- **MVP**: Phase 1 + 2 + US1 + the create/list subset of US2 (T018 `create`/`listAdmin`, T019, T021, T022) — the teacher can add pages and visitors can read them. Edit/delete/limit polish follows.
- **Incremental**: finish US2 (edit/delete/limit) -> US3 verification -> polish.
- Commit after each phase checkpoint.
