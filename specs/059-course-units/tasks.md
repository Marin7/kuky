---

description: "Task list for Course Units"
---

# Tasks: Course Units

**Input**: Design documents from `/specs/059-course-units/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Backend integration tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres, skipped locally). No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Backend paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = create units (P1), US2 = manage units (P2), US3 = public course page (P3)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V36__units.sql`: table `units` (id UUID PK default `gen_random_uuid()`, course_id VARCHAR(8) NOT NULL FK → `courses(id)`, title VARCHAR(100) NOT NULL, description VARCHAR(300) NOT NULL, display_order INT NOT NULL, created_at/updated_at TIMESTAMPTZ NOT NULL default `now()`), `CHECK (length(btrim(title)) > 0 AND length(btrim(description)) > 0)`, unique index `units_course_title_unique` on `(course_id, lower(title))`, index on `(course_id, display_order)` — per [data-model.md](data-model.md)

---

## Phase 2: Foundational (blocks all user stories)

**⚠️ CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create record `Unit(UUID id, String courseId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` in `BE/units/model/Unit.java`
- [X] T003 [P] Create `UnitNotFoundException` ("Unidad no encontrada.") and `DuplicateUnitTitleException` ("Ya existe una unidad con ese título en este curso.") in `BE/units/exception/`
- [X] T004 [P] Create response DTO records `UnitResponse(id, title, description)` (public) and `UnitAdminResponse(id, courseId, title, description, position, createdAt, updatedAt)` in `BE/units/dto/`
- [X] T005 Register handlers in `BE/config/GlobalExceptionHandler.java`: `UnitNotFoundException` → 404 `UNIT_NOT_FOUND`; `DuplicateUnitTitleException` → 409 `DUPLICATE_UNIT_TITLE` (depends on T003)
- [X] T006 Create `BE/units/repository/UnitRepository.java` (NamedParameterJdbcTemplate, `RowMapper<Unit>`) with the read/lock primitives: `findByCourse(courseId)` ordered by `display_order`, `findById(id)`, `lockCourse(courseId)` (`SELECT id FROM courses WHERE id = :id FOR UPDATE`), `existsTitleInCourse(courseId, title, excludeId)` (case-insensitive) (depends on T002)
- [X] T007 Create `BE/units/service/UnitService.java` skeleton (constructor with `UnitRepository` and `CourseRepository`, private `requireCourse(courseId)` throwing `CourseNotFoundException`, `toAdminResponse` mapper) (depends on T004, T006)
- [X] T008 Create `BE/units/controller/UnitAdminController.java` skeleton (`@RestController`, `@RequestMapping("/api/v1/admin")`, injects `UnitService`) — endpoints are added per story; no `SecurityConfig` change needed (`/api/v1/admin/**` is already ADMIN-only) (depends on T007)
- [X] T009 [P] Create `FE/lib/units.ts`: types `Unit` (public: id, title, description) and `AdminUnit` (adds courseId, position, createdAt, updatedAt), `apiCall` helper with `credentials: "include"` and `ApiError` handling (same pattern as `FE/lib/courses.ts`); endpoint functions are added per story
- [X] T010 [P] Add the unit strings (tab label "Unidades", form labels, validation/duplicate/error messages, empty states, confirm-delete text) to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts` under `admin.units.*`, plus `admin.tabs.units`
- [X] T011 Add a **Unidades** tab to `FE/components/admin/AdminPanel.tsx` (`VALID_TABS` entry `units`, `TabsTrigger` using `admin.tabs.units`, `TabsContent` rendering `<UnitsTab />`) and create the placeholder `FE/components/admin/units/UnitsTab.tsx` exporting `UnitsTab` (depends on T010)

**Checkpoint**: migration applies, backend compiles, empty tab renders in `/panel`.

---

## Phase 3: User Story 1 — Teacher creates a unit inside a course (Priority: P1) 🎯 MVP

**Goal**: Paula picks a course in the control panel and creates a unit (title + description, both required); it is saved to that course and listed.

**Independent Test**: In `/panel` → Unidades → pick B1 → create a unit; it appears in the B1 list. Empty title/description, over-length text, or a duplicate title in the same course shows a clear message. (Quickstart scenarios 1–2.)

### Tests for User Story 1

- [X] T012 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/units/UnitIntegrationTest.java` (extends `AbstractIntegrationTest`, MockMvc with `springSecurity()`, admin/student/anonymous helpers as in `CourseIntegrationTest`) with create/list tests: admin `POST` → 201 and appears in `GET /admin/courses/{id}/units`; second unit gets position 1; blank title / blank description → 400 `VALIDATION_ERROR`; 101-char title and 301-char description → 400; duplicate title differing only by case in same course → 409 `DUPLICATE_UNIT_TITLE`, same title in another course → 201; unknown course → 404 `COURSE_NOT_FOUND`; student and anonymous → 403/401

### Implementation for User Story 1

- [X] T013 [P] [US1] Create `CreateUnitRequest(@NotBlank @Size(max=100) String title, @NotBlank @Size(max=300) String description)` in `BE/units/dto/CreateUnitRequest.java`
- [X] T014 [US1] Add to `UnitRepository`: `countByCourse(courseId)` and `insert(courseId, title, description, displayOrder)` returning the new `Unit` (`INSERT … RETURNING`) in `BE/units/repository/UnitRepository.java`
- [X] T015 [US1] Add to `UnitService` (`@Transactional` where mutating): `listForCourse(courseId)` (404 if course missing) and `create(courseId, req)` — lock course row, trim title/description, re-check non-blank, pre-check duplicate title → `DuplicateUnitTitleException`, insert at `countByCourse`; also map `DuplicateKeyException` on the unique index to `DuplicateUnitTitleException` in `BE/units/service/UnitService.java`
- [X] T016 [US1] Add endpoints `GET /courses/{courseId}/units` and `POST /courses/{courseId}/units` (`@Valid`, 201) to `BE/units/controller/UnitAdminController.java`
- [X] T017 [P] [US1] Add `getAdminUnits(courseId)` and `createUnit(courseId, {title, description})` to `FE/lib/units.ts`
- [X] T018 [US1] Build `FE/components/admin/units/UnitsTab.tsx`: load courses via `getCourses()` from `FE/lib/courses.ts`, course selector (A1–B2, default first), list of the selected course's units (title, description) with loading/empty/error states, and a **Nueva unidad** dialog (Shadcn `Dialog`, title input max 100, description textarea max 300, required-field and server-error messages incl. duplicate title) that refreshes the list on success
- [ ] T019 [US1] Run the app and verify quickstart scenarios 1–2 in the browser; fix any issues found

**Checkpoint**: US1 fully functional and independently demonstrable (MVP).

---

## Phase 4: User Story 2 — Teacher manages existing units (Priority: P2)

**Goal**: Edit title/description, reorder within a course, move to another course, delete with confirmation.

**Independent Test**: With several units in a course: edit one, reorder two (persists after reload), move one to another course (appears last there), delete one (remaining order stays contiguous). (Quickstart scenario 3.)

### Tests for User Story 2

- [X] T020 [P] [US2] Extend `UnitIntegrationTest.java` with: `PUT /admin/units/{id}` updates fields and keeps position/course, duplicate title → 409, blank → 400, unknown id → 404 `UNIT_NOT_FOUND`; `PUT /admin/courses/{id}/units/order` reorders and persists, missing/extra/foreign id → 422 `VALIDATION_ERROR`; `PUT /admin/units/{id}/course` appends to target and re-compacts source, duplicate title in target → 409, unknown course → 404, same-course move is a no-op; `DELETE /admin/units/{id}` → 204 and remaining positions are 0..n-1, unknown id → 404; students/anonymous → 403/401 on each

### Implementation for User Story 2

- [X] T021 [P] [US2] Create `UpdateUnitRequest(@NotBlank @Size(max=100) title, @NotBlank @Size(max=300) description)`, `MoveUnitRequest(@NotBlank String courseId)`, `ReorderUnitsRequest(@NotNull List<UUID> orderedIds)` in `BE/units/dto/`
- [X] T022 [US2] Add to `UnitRepository`: `updateText(id, title, description)` (sets `updated_at`), `setCourseAndOrder(id, courseId, order)`, `setOrder(id, order)`, `deleteById(id)` in `BE/units/repository/UnitRepository.java`
- [X] T023 [US2] Add to `UnitService` in `BE/units/service/UnitService.java`: `update(id, req)`; `reorder(courseId, orderedIds)` (lock course; ids must equal the course's unit-id set exactly, else `IllegalArgumentException` → 422); `moveToCourse(id, targetCourseId)` (lock both course rows in id order, 404 for unknown target, no-op when same, duplicate check in target, append to target, re-compact source); `delete(id)` (lock course, delete, re-compact); private `compact(courseId)` helper rewriting `display_order` to 0..n-1
- [X] T024 [US2] Add endpoints `PUT /units/{id}`, `PUT /courses/{courseId}/units/order`, `PUT /units/{id}/course`, `DELETE /units/{id}` (204) to `BE/units/controller/UnitAdminController.java`
- [X] T025 [P] [US2] Add `updateUnit`, `reorderUnits(courseId, orderedIds)`, `moveUnit(id, courseId)`, `deleteUnit(id)` to `FE/lib/units.ts`
- [X] T026 [US2] Extend `FE/components/admin/units/UnitsTab.tsx`: per-unit **Editar** (reuse the create dialog in edit mode, with a "Curso" select that triggers move when changed), **Subir/Bajar** buttons (disabled at the ends; call reorder and refresh), and **Eliminar** with a confirmation `AlertDialog`; show server errors (duplicate title, not found) via the existing toast/inline pattern used in other admin tabs
- [ ] T027 [US2] Verify quickstart scenario 3 in the browser (edit, reorder + reload, move, delete); fix any issues found

**Checkpoint**: US1 and US2 both work independently.

---

## Phase 5: User Story 3 — Visitors see a course's units (Priority: P3)

**Goal**: The public course page lists the units in order with title and description; empty state when none.

**Independent Test**: Signed out, open `/cursos/b1` (with units) and `/cursos/a2` (without): ordered list vs. empty message. (Quickstart scenario 4.)

### Tests for User Story 3

- [X] T028 [P] [US3] Extend `back-end/src/test/java/com/kuky/backend/courses/CourseIntegrationTest.java`: public `GET /api/v1/courses/{id}` without auth returns `units` as `[{id,title,description}]` in position order after a reorder, and `[]` for a course with none; update any existing assertion that expected `units` to be the always-empty placeholder

### Implementation for User Story 3

- [X] T029 [US3] Change `BE/courses/dto/CourseDetailResponse.java` to `(String id, String name, List<UnitResponse> units)` and update `BE/courses/service/CourseService.java` `getCourse` to fill `units` from `UnitRepository.findByCourse` mapped to `UnitResponse` (update the stale "always empty" Javadoc comments)
- [X] T030 [P] [US3] Type `CourseDetail.units` as `Unit[]` (import from `FE/lib/units.ts`) in `FE/lib/courses.ts`
- [X] T031 [US3] Render the ordered units list (title + description, e.g. a numbered list of cards) in `FE/routes/cursos_.$courseId.tsx`, keeping the existing `courses.unitsEmpty` empty state
- [ ] T032 [US3] Verify quickstart scenarios 4–6 in a signed-out browser and via direct API calls (authz, `GET /api/v1/courses` unchanged); fix any issues found

**Checkpoint**: all three stories independently functional.

---

## Phase 6: Polish & Cross-Cutting

- [X] T033 [P] Update `CLAUDE.md`: replace the **Courses** note's "No units exist yet…" sentence with the new reality (units table `V36__units.sql`, `units` package, admin endpoints, public detail now returns units) and add a **Units** key-implementation note (ordering/locking, hard delete, duplicate-title rule) plus the **Unidades** tab in the `/panel` and `/cursos/{id}` rows of the pages table
- [X] T034 [P] Update `specs/058-course-concept/contracts/api.md` only if it states `units` is always empty — add a pointer to `specs/059-course-units/contracts/api.md`
- [X] T035 Run `./gradlew build` (back-end) and `npm run lint && npm run build` (front-end); fix any failures
- [ ] T036 Full quickstart pass (all 6 scenarios) in the browser at desktop and mobile widths

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → stories**: T001 first; Phase 2 blocks everything. Within Phase 2: T002/T003/T004/T009/T010 parallel; T005←T003; T006←T002; T007←T004,T006; T008←T007; T011←T010.
- **US1 (P1)** needs Phase 2 only. **US2 (P2)** extends the same service/repository/controller/tab files as US1, so implement after US1 (soft dependency on file overlap, not on behaviour). **US3 (P3)** needs only Phase 2 plus T015-era data to demo — it can be built in parallel with US2 (different files) once US1's create works.
- Same-file tasks (`UnitService`, `UnitRepository`, `UnitAdminController`, `UnitsTab`, `UnitIntegrationTest`, `units.ts`) are sequential across stories, hence no `[P]` on them.
- Polish (Phase 6) after all desired stories.

### Parallel opportunities

- Phase 2: T002, T003, T004, T009, T010 together.
- US1: T012 (test) ‖ T013 ‖ T017 before the service/controller/UI tasks.
- US2 ‖ US3 after US1: e.g. T028–T031 (public page) while T021–T026 (management) are in progress.
- Polish: T033 ‖ T034.

## Implementation Strategy

- **MVP**: Phases 1–3 (through T019) — teacher can create and list units per course. Demo-able immediately.
- **Increment 2**: Phase 4 — edit/reorder/move/delete.
- **Increment 3**: Phase 5 — students and visitors see units on the public course page. (Can be pulled ahead of US2 if visibility is wanted sooner.)
- Finish with Phase 6, then commit only this feature's files — **do not stage** the stale `AD` entries (`CourseAdminController`, `CoursesTab.tsx`, `specs/058-course-concept/research.md`) already in the index.
