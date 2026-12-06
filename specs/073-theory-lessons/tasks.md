---
description: "Task list for Theory Lessons"
---

# Tasks: Theory Lessons

**Input**: Design documents from `/specs/073-theory-lessons/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Included, following the repo's per-feature convention (a pure unit test + an integration test run in CI). Spec-level TDD was not requested, so tests come after the code they cover.

**Organization**: Grouped by user story. Back-end root: `back-end/src/main/java/com/kuky/backend/lessons/` (written `B/` below). Front-end root: `front-end/src/` (written `F/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US4 from spec.md

---

## Phase 1: Setup

No new project, dependency or tooling is needed (see plan.md). Nothing to do.

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: add the lesson `kind` to the data layer and expose it, without changing any behaviour.

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V50__lesson_kind.sql`: `ALTER TABLE lessons ADD COLUMN kind VARCHAR(10) NOT NULL DEFAULT 'REGULAR'` plus `CONSTRAINT lessons_kind_valid CHECK (kind IN ('REGULAR','THEORY'))`
- [X] T002 [P] Create enum `B/model/LessonKind.java` (`REGULAR`, `THEORY`) with a lenient `parse(String)` returning `REGULAR` for null and throwing `IllegalArgumentException` (→ 422 `VALIDATION_ERROR`) for unknown values
- [X] T003 Add `LessonKind kind` to the `Lesson` record in `B/model/Lesson.java` and read the `kind` column in the row mapper of `B/repository/LessonRepository.java`; extend `LessonRepository.insert(...)` with a `kind` argument (update every caller)
- [X] T004 [P] Add `kind` to `B/dto/LessonAdminResponse.java` and `B/dto/LessonResponse.java`; populate in `LessonService.toAdmin` and `LessonService.getUnitLessons` (`B/service/LessonService.java`)
- [X] T005 [P] Add `kind` to the `lesson` object in `B/dto/LessonViewResponse.java` and populate it in `LessonPageService.getLessonView` (`B/service/LessonPageService.java`)
- [X] T006 [P] Add `lessonKind` to `B/dto/LessonPageAdminResponse.java` and populate it in `LessonPageService.toAdmin` (look the lesson up via `LessonRepository`)
- [X] T007 [P] Add `kind: "REGULAR" | "THEORY"` types in `F/lib/lessons.ts` (`Lesson`, `AdminLesson`, a `LessonKind` type, `createLesson` input) and `F/lib/lessonPages.ts` (`LessonView.lesson.kind`, `AdminLessonPage.lessonKind`)

**Checkpoint**: app compiles and behaves exactly as before; responses now carry `kind`.

---

## Phase 3: User Story 1 — Teacher creates a theory lesson (Priority: P1) 🎯 MVP

**Goal**: choose Teoría when creating a lesson; it gets exactly one auto-created page that cannot be added to or deleted.

**Independent Test**: quickstart scenarios 1, 2, 4 (page part) and 8.

- [X] T008 [US1] Add optional `String kind` to `B/dto/CreateLessonRequest.java`; in `LessonService.create` (`B/service/LessonService.java`) parse it with `LessonKind.parse`, pass it to `insert`, and for `THEORY` insert one page (title = lesson title, empty description, position 0) in the same transaction via `LessonPageRepository.insert`. Do not add `kind` to `UpdateLessonRequest`; confirm `moveToUnit` keeps it
- [X] T009 [P] [US1] Create `B/exception/TheoryLessonPageException.java` (409, code `THEORY_LESSON_SINGLE_PAGE`) and map it in `GlobalExceptionHandler` (match how `LessonPageLimitException` is mapped)
- [X] T010 [US1] In `B/service/LessonPageService.java`, throw `TheoryLessonPageException` from `create` and `delete` when the lesson's kind is `THEORY` (check after the lesson lock, using the locked lesson row)
- [X] T011 [US1] In `F/components/admin/lessons/LessonsTab.tsx` add a lesson-type selector (Regular default / Teoría) to the create form and pass `kind` to `createLesson` in `F/lib/lessons.ts`; show a Teoría marker on theory lessons in the teacher's list (reuse `LessonKindBadge`, created in T025 — until then render the text inline and swap later)
- [X] T012 [US1] In `F/components/admin/lessons/LessonPagesDialog.tsx`, when the lesson is THEORY hide **Nueva página**, delete and move up/down, and show only **Edit** for its single page (the dialog needs the lesson's `kind` from `LessonsTab` props)
- [X] T013 [P] [US1] Add strings (type label, "Regular", "Teoría", helper text, single-page note) to `F/i18n/locales/es.ts`, `en.ts`, `ro.ts`
- [X] T014 [P] [US1] Integration test `back-end/src/test/java/com/kuky/backend/lessons/TheoryLessonIntegrationTest.java` (page/kind part): create THEORY → one page titled like the lesson; omitted kind → REGULAR with no page; bad kind → 422; add page → 409; delete the page → 409; move to another unit keeps kind and page; update does not change kind

**Checkpoint**: teacher can create theory lessons and see they have one fixed page.

---

## Phase 4: User Story 2 — Teacher writes theory content (Priority: P1)

**Goal**: the theory page accepts only text, images and groups (children: text/images), and holds long content.

**Independent Test**: quickstart scenarios 3 and 4 (block part).

- [X] T015 [P] [US2] Create pure helper `B/service/TheoryBlocks.java` with `static boolean isAllowed(String type, String parentType)` (top level: `TEXT`, `IMAGE`, `GROUP`; inside a `GROUP`: `TEXT`, `IMAGE`; everything else false)
- [X] T016 [US2] In `PageBlockService.create` (`B/service/PageBlockService.java`), after the page lock, load the page's lesson; if `THEORY` and `!TheoryBlocks.isAllowed(type, parentType)` throw `IllegalArgumentException("Las lecciones de teoría solo admiten texto, imágenes y grupos.")` (→ 422). Resolve `parentType` from the parent block when `parentId` is set
- [X] T017 [US2] In `F/components/admin/lessons/PageContentEditor.tsx`, read `lessonKind` from the loaded page and, for THEORY, hide the add buttons for activity, fill-answer, true/false, drag-drop, button and text input (top level), and hide the per-group button/text-input adders inside `GroupBlockCard`/`F/components/admin/lessons/GroupBlockCard.tsx`
- [X] T018 [P] [US2] Unit test `back-end/src/test/java/com/kuky/backend/lessons/TheoryBlocksTest.java` covering every block type at top level and inside a group
- [X] T019 [US2] Extend `TheoryLessonIntegrationTest` (block part): THEORY page accepts TEXT/IMAGE/GROUP and group children TEXT/IMAGE; each of BUTTON, TEXT_INPUT, ACTIVITY, FILL_ANSWER, TRUE_FALSE, DRAG_DROP at top level → 422; BUTTON inside a group → 422; a REGULAR lesson still accepts all of them; 100 blocks fit, the 101st → `LESSON_PAGE_BLOCK_LIMIT_REACHED`

**Checkpoint**: content is restricted server-side and in the builder; regular pages unchanged.

---

## Phase 5: User Story 3 — Visitor reads one scrollable page (Priority: P1)

**Goal**: public theory lessons render as one long page, without page navigation.

**Independent Test**: quickstart scenarios 5, 6 and 7.

- [X] T020 [US3] In `F/routes/lecciones.$lessonId.tsx`, branch on `lesson.kind === "THEORY"`: render lesson title + description, then the single page's blocks (reuse the existing block/row rendering) with no "Página X de N", previous/next, jump-to-page or page title; keep the back link to the unit and the "no content yet" state; ignore `?pagina=` and strip it with `replace`
- [ ] T021 [P] [US3] Verify the layout on a 375 px viewport: rows stack and nothing scrolls horizontally with ~100 blocks (adjust classes in the theory branch of `F/routes/lecciones.$lessonId.tsx` if needed)
- [X] T022 [P] [US3] Add strings (e.g. theory "no content yet" wording if it differs) to `F/i18n/locales/es.ts`, `en.ts`, `ro.ts`
- [X] T023 [US3] Extend `LessonPageIntegrationTest` or `TheoryLessonIntegrationTest`: public `GET /api/v1/lessons/{id}` for a THEORY lesson returns `lesson.kind = THEORY` and exactly one page; a regular lesson still returns `REGULAR`

**Checkpoint**: students can read theory lessons end to end.

---

## Phase 6: User Story 4 — Theory is recognizable in the unit (Priority: P2)

**Goal**: unit page labels theory lessons "Teoría".

**Independent Test**: quickstart scenario 5 (badge part).

- [X] T024 [P] [US4] Create `F/components/lessons/LessonKindBadge.tsx` (small "Teoría" badge, renders nothing for `REGULAR`)
- [X] T025 [US4] Use `LessonKindBadge` on the lesson cards in `F/routes/unidades.$unitId.tsx` (order unchanged) and replace the inline marker from T011 in `LessonsTab.tsx`
- [X] T026 [P] [US4] Integration check in `TheoryLessonIntegrationTest`: `GET /api/v1/units/{id}/lessons` returns each lesson's `kind` in the teacher's order for a mixed unit

**Checkpoint**: all four stories work independently.

---

## Phase 7: Polish & Cross-Cutting

- [X] T027 Document the feature in `CLAUDE.md`: add a **Theory lessons** bullet under Key implementation notes (V50, kind immutability, single auto-created page, `THEORY_LESSON_SINGLE_PAGE`, allowed block rule mirrored in the builder) and update the `/lecciones/{id}`, `/unidades/{id}` and `/panel` rows
- [X] T028 Run `./gradlew build` (back-end) and `npm run lint && npm run build` (front-end); fix any issues
- [ ] T029 Walk through every scenario in [quickstart.md](quickstart.md) in the browser (desktop + 375 px), including the regression scenario 7

---

## Dependencies & Execution Order

- **Foundational (T001–T007)** first: T001 → T003; T002 before T003; T004–T007 after T003 (T005/T006 also need T003).
- **US1** needs Foundational. T008 needs T002/T003; T010 needs T009; T012 needs T011 props; T014 after T008–T010.
- **US2** needs Foundational and (for the integration test T019) T008 to create theory lessons; T016 needs T015; T017 needs T007.
- **US3** needs Foundational (T005, T007) and, to test with real data, US1. T020 is independent of US2.
- **US4** needs Foundational (T004, T007); T025 touches `LessonsTab.tsx` after T011.
- **Polish** last.

### Parallel opportunities

- Foundational: T002 ∥ T004 ∥ T005 ∥ T006 ∥ T007 once T003 is done.
- US1: T009 ∥ T013 ∥ T014 (after T008/T010).
- US2: T015 ∥ T018 early; T017 (front-end) ∥ T016 (back-end).
- US3 and US4 front-end tasks touch different files (`lecciones.$lessonId.tsx` vs `unidades.$unitId.tsx`) and can run in parallel with each other and with US2.

## Implementation Strategy

- **MVP**: Foundational + US1 + US2 + US3 (teacher can create, fill and publish a theory lesson that students read). US4 (badge) is a polish-level increment.
- Deliver in order: Foundational → US1 → US2 → US3 → US4 → Polish, verifying each checkpoint in the browser per the constitution before moving on.
