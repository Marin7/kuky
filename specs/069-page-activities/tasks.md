---

description: "Task list for Lesson Page Activities (reworked from choice questions)"
---

# Tasks: Lesson Page Activities

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Note**: This replaces the first task list (self-contained choice question, V45). Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (`BE/`), front-end under `front-end/src/` (`FE/`).

## Phase 1: Setup

- [X] T001 `back-end/src/main/resources/db/migration/V46__lesson_page_activity_blocks.sql`: drop the type and no-nesting checks, convert existing `CHOICE_QUESTION` rows to `ACTIVITY` + `BUTTON` children (labels cut to 40, `correctButtonId` from `correctIndex`; a question inside a group moves to the page end), re-add `type IN ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP','ACTIVITY')` and `type NOT IN ('GROUP','ACTIVITY') OR parent_block_id IS NULL`.

## Phase 2: Foundational

- [X] T002 [P] `BE/lessons/service/ActivityContent.java`: pure normalizer (prompt 0–300, explanation 0–300 and text-only, `correctButtonId` UUID or null, unknown keys dropped), `correctButtonId(...)`, `explanation(...)`, `isPlayable(content, answers)`, constants (`MAX_ANSWERS = 4`, `MIN_ANSWERS = 2`).
- [X] T003 [P] `back-end/src/test/.../ActivityContentTest.java` (pure unit).
- [X] T004 [P] `BE/lessons/model/PageBlock.java`: `publicContent()` returns `{prompt}` for an ACTIVITY, `viewContent()` otherwise; test in `PageBlockPublicContentTest.java`.
- [X] T005 [P] `BE/lessons/exception/ActivityFullException.java` + `GlobalExceptionHandler` mapping to `409 ACTIVITY_FULL`.
- [X] T006 `BE/lessons/service/PageLayout.java`: activity entries in the `groups` map take only `BUTTON` children, one per row, ≤ 4 (`ActivityFullException`), never a container; cases added to `PageLayoutTest.java`.
- [X] T007 `BE/lessons/service/PageBlockService.java`: `TYPE_ACTIVITY`; create under an activity (buttons only, ≤ 4; containers never nest); an activity starts with no correct answer; update validates `correctButtonId` is a child; deleting the correct answer and a layout that moves it out clear it; admin children for both containers; `check(activityId, buttonId)`.
- [X] T008 `BE/lessons/service/LessonPageService.java`: public view uses `publicContent()` for blocks and children and leaves out activities that are not playable.
- [X] T009 `BE/lessons/dto/CheckAnswerRequest.java` (`buttonId`), `CheckAnswerResponse.java`, `controller/LessonBlockCheckController.java`; `SecurityConfig` keeps `POST /api/v1/lesson-page-blocks/*/check` public.
- [X] T010 [P] `FE/lib/pageBlocks.ts`: `ACTIVITY_*` constants, `ActivityBlock`/`AdminActivityBlock` types, `createActivityBlock`, `updateActivityBlock`, `checkActivityAnswer`, `activityChecker` (local when the content carries `correctButtonId`); `FE/lib/pageLayout.ts`: `Arrangement.noGroup` guards in `moveIntoGroup`/`moveBesideInGroup`.
- [X] T011 [P] `FE/components/lessons/ButtonBlockView.tsx`: optional `onClick`, `disabled`, `state`, `bare` (still inert by default).

## Phase 3: US1 — Teacher builds an activity

- [X] T012 [P] [US1] `back-end/src/test/.../ActivityBlockIntegrationTest.java` (CI): create/answers/limit/only buttons/correct must be a child/clearing/layout/ungroup refused/auth.
- [X] T013 [P] [US1] `FE/components/admin/lessons/ActivityDetailsEditor.tsx` and `ActivityBlockCard.tsx` (frame, "Actividad · n/4", what is missing, try-it preview).
- [X] T014 [US1] `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad**, **Añadir respuesta**, correct radio, answer reorder and edit/delete, activity edit/delete (own confirmation texts), activities kept out of the generic groups and their answer order merged into every layout save.
- [X] T015 [P] [US1] i18n (es/en/ro) for the builder strings.
- [ ] T016 [US1] Verify in the running app as teacher (quickstart §2). **Needs a teacher login.**

## Phase 4: US2 — Visitors answer

- [X] T017 [P] [US2] Public view and check cases in `ActivityBlockIntegrationTest.java` (no answer/explanation in public JSON, non-playable hidden, check right/wrong/invalid/404, no writes).
- [X] T018 [US2] `FE/components/lessons/ActivityBlockView.tsx` and the `ACTIVITY` branch in `BlockRenderer.tsx`.
- [X] T019 [P] [US2] i18n (es/en/ro) for the visitor strings.
- [ ] T020 [US2] Verify in the running app as a visitor (quickstart §3), including a V46-converted question and a phone-width check.

## Phase 5: Polish

- [X] T021 [P] Update `CLAUDE.md` (Page activities bullet, Current pages rows).
- [ ] T022 `./gradlew build` and `npm run lint && npm run build` pass.
- [ ] T023 Run the full quickstart once more; re-grep the back-end for `viewContent()` on non-admin paths.

## Dependencies

Setup → Foundational → US1 → US2 → Polish; the visitor-side back-end (T008, T009) only needs Foundational. T016, T020 and T023 need a running back-end with V46 applied (restart it).
