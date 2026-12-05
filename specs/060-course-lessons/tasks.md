---

description: "Task list for Unit Lessons"
---

# Tasks: Unit Lessons

**Input**: Design documents from `/specs/060-course-lessons/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end integration tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres, skipped locally). No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = create lessons (P1), US2 = manage lessons (P2), US3 = public unit lessons page (P3)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V37__lessons.sql`: table `lessons` (id UUID PK default `gen_random_uuid()`, unit_id UUID NOT NULL FK → `units(id)` **ON DELETE RESTRICT**, title VARCHAR(100) NOT NULL, description VARCHAR(300) NOT NULL, display_order INT NOT NULL, created_at/updated_at TIMESTAMPTZ NOT NULL default `now()`), `CHECK (length(btrim(title)) > 0 AND length(btrim(description)) > 0)`, unique index `lessons_unit_title_unique` on `(unit_id, lower(title))`, index on `(unit_id, display_order)` — per [data-model.md](data-model.md)

---

## Phase 2: Foundational (blocks all user stories)

**⚠️ CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create record `Lesson(UUID id, UUID unitId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` in `BE/lessons/model/Lesson.java`
- [X] T003 [P] Create `LessonNotFoundException` ("Lección no encontrada.") and `DuplicateLessonTitleException` ("Ya existe una lección con ese título en esta unidad.") in `BE/lessons/exception/`
- [X] T004 [P] Create `UnitHasLessonsException` ("No se puede eliminar la unidad: mueve o elimina primero sus lecciones.") in `BE/units/exception/UnitHasLessonsException.java`
- [X] T005 [P] Create response DTO records `LessonResponse(id, title, description)` (public) and `LessonAdminResponse(id, unitId, title, description, position, createdAt, updatedAt)` in `BE/lessons/dto/`
- [X] T006 Register handlers in `BE/config/GlobalExceptionHandler.java`: `LessonNotFoundException` → 404 `LESSON_NOT_FOUND`; `DuplicateLessonTitleException` → 409 `DUPLICATE_LESSON_TITLE`; `UnitHasLessonsException` → 409 `UNIT_HAS_LESSONS` (depends on T003, T004)
- [X] T007 Add `lockUnit(UUID unitId)` (`SELECT id FROM units WHERE id = :id FOR UPDATE`) to `BE/units/repository/UnitRepository.java`
- [X] T008 Create `BE/lessons/repository/LessonRepository.java` (NamedParameterJdbcTemplate, `RowMapper<Lesson>`) with read primitives: `findAll()` ordered by unit then `display_order`, `findByUnit(unitId)` ordered, `findById(id)`, `countByUnit(unitId)`, `existsTitleInUnit(unitId, title, excludeId)` (case-insensitive) (depends on T002)
- [X] T009 Create `BE/lessons/service/LessonService.java` skeleton (constructor with `LessonRepository`, `UnitRepository`; private `requireUnit(unitId)` throwing `UnitNotFoundException`; `toAdminResponse` mapper) (depends on T005, T007, T008)
- [X] T010 Create `BE/lessons/controller/LessonAdminController.java` skeleton (`@RestController`, `@RequestMapping("/api/v1/admin")`, injects `LessonService`) — endpoints added per story; no `SecurityConfig` change needed for admin (depends on T009)
- [X] T011 [P] Create `FE/lib/lessons.ts`: types `Lesson` (public: id, title, description), `AdminLesson` (adds unitId, position, createdAt, updatedAt), `UnitLessons`, `apiCall` helper with `credentials: "include"` and `ApiError` handling (same pattern as `FE/lib/units.ts`); endpoint functions added per story
- [X] T012 [P] Add i18n namespaces for lessons (`admin.tabs.lessons` = "Lecciones", `admin.lessons.*`, `unit.*` public page strings) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: migration, model, errors, repository/service/controller skeletons and front-end types exist.

---

## Phase 3: User Story 1 — Teacher creates a lesson inside a unit (Priority: P1) 🎯 MVP

**Goal**: From the new Lecciones tab the teacher picks a course and unit and creates a lesson (title + description); it is listed under that unit, appended last.

**Independent Test**: In `/panel` → Lecciones, create a lesson in a unit and see it listed; empty/over-length fields, missing unit and duplicate titles are rejected with clear messages; with no units a hint points to Unidades.

### Tests for User Story 1

- [X] T013 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/LessonIntegrationTest.java` (follow `UnitIntegrationTest` setup/auth helpers) with create cases: valid create appended last (order 0, 1…), blank title/description → 400, 101-char title → 400, duplicate title case-insensitively in same unit → 409 `DUPLICATE_LESSON_TITLE`, same title in another unit OK, unknown unit → 404 `UNIT_NOT_FOUND`, `GET /api/v1/admin/lessons` lists them ordered, non-admin and signed-out → 403/401

### Implementation for User Story 1

- [X] T014 [P] [US1] Create `CreateLessonRequest(@NotBlank @Size(max=100) title, @NotBlank @Size(max=300) description)` in `BE/lessons/dto/CreateLessonRequest.java`
- [X] T015 [US1] Add write primitives to `BE/lessons/repository/LessonRepository.java`: `insert(unitId, title, description, displayOrder)` returning the row (depends on T008)
- [X] T016 [US1] Implement `listAll()` and `create(unitId, req)` in `BE/lessons/service/LessonService.java`: `requireUnit`, `lockUnit`, trim, duplicate pre-check, `insert` at `countByUnit`, map `DuplicateKeyException` → `DuplicateLessonTitleException`; one `@Transactional` (depends on T014, T015)
- [X] T017 [US1] Add `GET /api/v1/admin/lessons` and `POST /api/v1/admin/units/{unitId}/lessons` (201) to `BE/lessons/controller/LessonAdminController.java` (depends on T016)
- [X] T018 [P] [US1] Add `getAdminLessons()` and `createLesson(unitId, input)` plus `LESSON_TITLE_MAX = 100` / `LESSON_DESCRIPTION_MAX = 300` to `FE/lib/lessons.ts`
- [X] T019 [US1] Create `FE/components/admin/lessons/LessonsTab.tsx` (modeled on `FE/components/admin/units/UnitsTab.tsx`): load courses (`FE/lib/courses.ts`), units (`getAdminUnits` per course) and all lessons; course selector → unit selector → that unit's lesson list; "Nueva lección" form (title + description, counters against the max lengths, inline field errors, friendly message for `DUPLICATE_LESSON_TITLE`); when there are no units show a hint pointing to the Unidades tab (depends on T011, T012, T018)
- [X] T020 [US1] Register the tab in `FE/components/admin/AdminPanel.tsx` (`"lessons"` in the tab list, `TabsTrigger` labelled `admin.tabs.lessons`, `TabsContent` rendering `<LessonsTab />`) (depends on T019)

**Checkpoint**: US1 works end-to-end and is demoable (MVP).

---

## Phase 4: User Story 2 — Teacher manages existing lessons (Priority: P2)

**Goal**: Edit, reorder within a unit, move to another unit (any course), and delete lessons (with confirmation); the unit delete guard protects lessons.

**Independent Test**: With several lessons in a unit, edit one, reorder two, move one to a unit in another course, delete one; order stays contiguous after each change; deleting a unit that has lessons is refused.

### Tests for User Story 2

- [X] T021 [P] [US2] Extend `LessonIntegrationTest.java`: edit (incl. duplicate → 409, unknown id → 404), reorder (valid; id-set mismatch → 422), move to another unit incl. in another course (appended last, source compacted, duplicate in target → 409, same unit no-op), delete (204, order compacted, unknown → 404), a unit moved to another course keeps its lessons
- [X] T022 [P] [US2] Extend `back-end/src/test/java/com/kuky/backend/units/UnitIntegrationTest.java`: deleting a unit with lessons → 409 `UNIT_HAS_LESSONS` (unit and lessons unchanged); after the lessons are removed the delete succeeds

### Implementation for User Story 2

- [X] T023 [P] [US2] Create `UpdateLessonRequest`, `MoveLessonRequest(@NotNull UUID unitId)` and `ReorderLessonsRequest(@NotNull List<UUID> orderedIds)` in `BE/lessons/dto/`
- [X] T024 [US2] Add to `BE/lessons/repository/LessonRepository.java`: `updateText(id, title, description)` (sets `updated_at`), `setUnitAndOrder(id, unitId, order)`, `setOrder(id, order)`, `deleteById(id)` (depends on T008)
- [X] T025 [US2] Implement in `BE/lessons/service/LessonService.java`: `update` (lock unit, duplicate check), `reorder` (exact id-set else `IllegalArgumentException` → 422), `moveToUnit` (lock both unit rows in UUID order, duplicate check in target, append last, compact source, no-op when same unit), `delete` (lock unit, delete, compact), private `compact(unitId)` (depends on T023, T024)
- [X] T026 [US2] Add endpoints to `BE/lessons/controller/LessonAdminController.java`: `PUT /api/v1/admin/units/{unitId}/lessons/order`, `PUT /api/v1/admin/lessons/{id}`, `PUT /api/v1/admin/lessons/{id}/unit`, `DELETE /api/v1/admin/lessons/{id}` (204) (depends on T025)
- [X] T027 [US2] Add the delete guard to `BE/units/service/UnitService.java` `delete`: lock the unit row via `lockUnit`, then delete; catch `DataIntegrityViolationException` from the FK and throw `UnitHasLessonsException` before any re-compaction (depends on T004, T006, T007)
- [X] T028 [P] [US2] Add `updateLesson`, `reorderLessons`, `moveLesson`, `deleteLesson` to `FE/lib/lessons.ts`
- [X] T029 [US2] Extend `FE/components/admin/lessons/LessonsTab.tsx`: inline edit, move up/down (persisted via reorder), move-to dialog with course + unit pickers, delete with confirmation dialog, and a friendly message when `UNIT_HAS_LESSONS` is returned (also surface it in `FE/components/admin/units/UnitsTab.tsx` delete handler) (depends on T028)
- [X] T030 [P] [US2] Add the new i18n strings for edit/move/delete/confirm/`UNIT_HAS_LESSONS` to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: US1 and US2 both work independently.

---

## Phase 5: User Story 3 — Visitors browse a unit's lessons (Priority: P3)

**Goal**: A public page per unit lists its lessons in order; course-page unit cards link to it.

**Independent Test**: Signed out, open a course, click a unit, see its lessons in order with title + description; empty unit shows an empty state; unknown id shows not-found; back link returns to the course.

### Tests for User Story 3

- [X] T031 [P] [US3] Extend `LessonIntegrationTest.java`: public `GET /api/v1/units/{unitId}/lessons` works signed out, returns unit (with `courseId`/`courseName`) and lessons ordered, `[]` for an empty unit, 404 `UNIT_NOT_FOUND` for unknown id

### Implementation for User Story 3

- [X] T032 [P] [US3] Create `UnitLessonsResponse(UnitInfo unit, List<LessonResponse> lessons)` (nested `UnitInfo(id, title, description, courseId, courseName)`) in `BE/lessons/dto/UnitLessonsResponse.java`
- [X] T033 [US3] Add `getUnitLessons(unitId)` to `BE/lessons/service/LessonService.java` (`@Transactional(readOnly = true)`; read unit via `UnitRepository` and course name via `CourseRepository`, lessons via `findByUnit`) (depends on T032)
- [X] T034 [US3] Create `BE/lessons/controller/UnitLessonsController.java` with `GET /api/v1/units/{unitId}/lessons` (depends on T033)
- [X] T035 [US3] Permit it in `BE/config/SecurityConfig.java`: add `HttpMethod.GET, "/api/v1/units/*/lessons"` to the existing public `permitAll` matchers (next to `/api/v1/courses/**`) (depends on T034)
- [X] T036 [P] [US3] Add `getUnitLessons(unitId)` to `FE/lib/lessons.ts`
- [X] T037 [US3] Create `FE/routes/unidades.$unitId.tsx` (route `/unidades/$unitId`, SEO head, loading/not-found/error/empty states, ordered lesson cards with title + description, back link to `/cursos/{courseId}`; client fetch in `useEffect` per SSR rule) (depends on T036, T012)
- [X] T038 [US3] Make each unit card in `FE/routes/cursos_.$courseId.tsx` a `Link` to `/unidades/$unitId`; do not edit `routeTree.gen.ts` by hand (it regenerates) (depends on T037)

**Checkpoint**: all three stories independent and complete.

---

## Phase 6: Polish & Cross-Cutting

- [X] T039 Run `./gradlew build` in `back-end/` and `npm run lint && npm run format && npm run build` in `front-end/`; fix any findings
- [ ] T040 Walk through every scenario in [quickstart.md](quickstart.md) in a running browser (admin tab incl. no-units hint, move across courses, unit delete guard, public page empty/not-found/back link, authorization) and fix issues — PARTIAL: public unit page (empty state, back link, course-card links) and public/401/404 API checked live; the admin Lecciones tab and the integration tests still need a signed-in admin session / CI
- [X] T041 Update `CLAUDE.md`: add a **Lessons** implementation note (table, per-unit ordering, unit lock, `ON DELETE RESTRICT` guard → `UNIT_HAS_LESSONS`, public `/api/v1/units/{id}/lessons`, `/unidades/{id}` page, Lecciones tab) and rows for `/unidades/{id}` and the panel tab in "Current pages"; adjust the **Units** note that says delete is a plain hard delete "until then"

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → Phases 3–5 → Phase 6.** Phase 2 blocks everything.
- **US1 (P1)** needs only Phase 2. **US2 (P2)** builds on the US1 tab/service files (T016, T019). **US3 (P3)** needs only Phase 2 on the back-end but its page is most useful after US1 provides data; T038 touches an existing route only.
- Within a story: tests → DTOs → repository → service → controller → front-end lib → UI.
- T013/T021/T031 share one test file: write sequentially. T019, T029 share `LessonsTab.tsx`; T025/T016/T033 share `LessonService.java`.

## Parallel Opportunities

- Phase 2: T002, T003, T004, T005, T011, T012 in parallel.
- US1: T013, T014 and T018 in parallel; US2: T021, T022, T023, T028, T030 in parallel; US3: T031, T032, T036 in parallel.
- After Phase 2, one person can take the back-end of US3 (T032–T035) while another builds the US1 tab.

## Implementation Strategy

- **MVP**: Phase 1 + 2 + US1 (T001–T020): teacher can create lessons per unit in the panel.
- **Increment 2**: US2 (T021–T030) — manage lessons and the unit delete guard.
- **Increment 3**: US3 (T031–T038) — public unit page.
- Finish with Phase 6; verify in the browser before marking complete.
