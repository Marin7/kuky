# Tasks: Linked Activity Answers

**Input**: design documents in `specs/074-linked-activity-answers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md
**Tests**: requested by the brief (ActivityContentTest + integration tests), so included.

Paths: back-end `back-end/src/main/java/com/kuky/backend/lessons/` (written `BE/`), tests `back-end/src/test/java/com/kuky/backend/lessons/` (`BET/`), front-end `front-end/src/` (`FE/`).

## Phase 1: Setup

- [X] T001 Re-read the current activity code paths to anchor edits: `BE/service/ActivityContent.java`, `BE/service/PageBlockService.java`, `BE/service/PageLayout.java`, `BE/service/LessonPageService.java`, `BE/model/PageBlock.java`, `FE/lib/pageBlocks.ts`, `FE/components/lessons/{ActivityBlockView,ButtonBlockView,BlockRenderer}.tsx`, `FE/components/admin/lessons/{ActivityBlockCard,ActivityDetailsEditor,PageContentEditor}.tsx` (no edits)

## Phase 2: Foundational (blocks all stories)

- [X] T002 Create migration `back-end/src/main/resources/db/migration/V51__linked_activity_answers.sql`: for every `ACTIVITY` with `BUTTON` children, shift later top-level `display_order`/`row_index` by the child count, re-parent the children to top level right after the activity (consecutive positions, one row each, ids kept), and write `answerIds` (child order) into the activity content keeping `correctButtonId`; no 100-block cap; constraints unchanged
- [X] T003 [P] Rewrite `BE/service/ActivityContent.java`: `normalize` accepts/returns `{prompt, explanation, answerIds, correctButtonId}` (UUID strings, distinct, ≤ `MAX_ANSWERS`, missing → `[]`); add `answerIds(JsonNode)` accessor; `isPlayable(stored, existingButtonIds)` = ≥ 2 existing answers and correct among them
- [X] T004 [P] Update `BET/ActivityContentTest.java` for `answerIds` (defaults, duplicates, over 4, bad UUID, correct not in list is a service concern, playable rules)
- [X] T005 [P] Update `BE/service/PageLayout.java`: remove the activity-as-container branch; an activity key in `groups` → 422; keep activity-as-child → 422; update `BET/PageLayoutTest.java`
- [X] T006 [P] Mirror the model in `FE/lib/pageBlocks.ts`: `ActivityContent.answerIds`, `activityId?` on button blocks (public and admin), activity blocks no longer carry `children`; keep `ACTIVITY_*` limits identical to the server; adjust `activityChecker`

**Checkpoint**: content model agreed on both sides; migration ready.

## Phase 3: User Story 1 — Link existing buttons as answers (P1) 🎯 MVP

**Goal**: teacher links 2–4 existing buttons (anywhere) to an activity and marks one correct.
**Independent test**: create 3 buttons (one in a group), add an activity, link them, mark one correct; invalid links are refused.

- [X] T007 [US1] Implement link validation in `BE/service/PageBlockService.java` (create ACTIVITY and update content, under `lockPage`): every id is a `BUTTON` of this page (top level or in a group), none linked to another activity, no duplicates, > 4 → `ActivityFullException` (409), `correctButtonId` ∈ `answerIds`, otherwise 422; refuse a `BUTTON` created with `parentId` = an activity
- [X] T008 [US1] Admin responses: add `activityId` to linked buttons and `answerIds` in activity content in `BE/model/PageBlock.java`, `BE/dto/PageBlockAdminResponse.java` and the mapper in `PageBlockService`; admin activity no longer lists `children`
- [X] T009 [P] [US1] Integration tests `BET/ActivityLinkIntegrationTest.java`: link success; other-page, non-button, already-linked-elsewhere, duplicate, 5th (409), correct not linked, button parentId = activity (422)
- [X] T010 [P] [US1] Create `FE/components/admin/lessons/ActivityAnswersPicker.tsx`: lists the page's unlinked buttons (labels) to link, shows linked buttons with unlink, radio for correct, up/down reorder, 4-answer cap
- [X] T011 [US1] Rework `FE/components/admin/lessons/ActivityDetailsEditor.tsx` to embed the picker and save `answerIds`/`correctButtonId` via `updateActivityBlock`; wire `FE/components/admin/lessons/PageContentEditor.tsx` (**Añadir actividad** top level, remove **Añadir respuesta**, pass the page's buttons)
- [X] T012 [US1] Update `FE/components/admin/lessons/ActivityBlockCard.tsx`: list linked answers with labels, show what is missing (< 2 answers, no correct) and the try-it preview; keep `Arrangement.noGroup` handling for activities in `FE/lib/pageLayout.ts` and drop activity-children logic there
- [X] T013 [P] [US1] Add es/en/ro strings for the picker/card in `FE/i18n/locales/{es,en,ro}.ts`

**Checkpoint**: teacher can build a working linked activity (admin side).

## Phase 4: User Story 2 — Visitor answers with buttons placed anywhere (P1)

**Goal**: visitors click linked buttons wherever they are; feedback appears in the activity block.
**Independent test**: public lesson with a linked button inside a group: wrong then right answer; no leaks; non-playable activity hidden.

- [X] T014 [US2] Update `BE/service/LessonPageService.java` `getLessonView`: resolve playable activities from `answerIds` over all page buttons (top level and group children), tag their buttons with `activityId`, drop non-playable activities (their buttons stay untagged), activities carry no `children`; add `activityId` to `BE/dto/PageBlockResponse.java`; `PageBlock.publicContent()` for ACTIVITY stays `{prompt}`
- [X] T015 [US2] Update `check` in `BE/service/PageBlockService.java`: answers = `answerIds`; playable rule from existing buttons; `buttonId` not in `answerIds` → 422; unknown/non-activity/non-playable → 404; explanation only when correct; `BE/controller/LessonBlockCheckController.java` contract unchanged
- [X] T016 [P] [US2] Integration tests `BET/ActivityLinkIntegrationTest.java` (public): button inside a group is tagged `activityId`; JSON never contains `answerIds`/`correctButtonId`/`explanation`; non-playable activity absent and buttons untagged; check right/wrong/422/404
- [X] T017 [US2] Create `FE/components/lessons/ActivityContext.tsx` (page-level provider keyed by `activityId`: status, wrong/correct button ids, `select(activityId, buttonId)` using `activityChecker`, lock after correct)
- [X] T018 [US2] Update `FE/components/lessons/ActivityBlockView.tsx` (prompt + feedback/explanation from the context, also with empty prompt), `FE/components/lessons/ButtonBlockView.tsx` (answer state/onClick from context when `activityId` present, inert otherwise) and `FE/components/lessons/BlockRenderer.tsx`; wrap the public page renderer and the builder preview in the provider (builder checks locally from admin content)
- [X] T019 [P] [US2] Add visitor strings if any new ones are needed in `FE/i18n/locales/{es,en,ro}.ts`

**Checkpoint**: end-to-end play works for new content.

## Phase 5: User Story 4 — Existing activities keep working (P1)

**Goal**: V51 converts old container activities without changing behaviour.
**Independent test**: DB with old activities → apply V51 → same answers/order/correct, public behaviour identical.

- [X] T020 [US4] Integration test `BET/ActivityMigrationIntegrationTest.java`: seed container activities (incl. one in a page that would exceed 100 blocks, and one followed by other blocks) at the V50 schema, run V51 logic, assert re-parenting, order, rows, `answerIds`, `correctButtonId`, later blocks shifted, overflow page converted without data loss
- [X] T021 [US4] Remove obsolete activity-children handling now unreachable (`findChildren`-based activity paths, `clearCorrectIfAnswer`, activity branches in layout save) in `BE/service/PageBlockService.java`, `BE/repository/PageBlockRepository.java`

## Phase 6: User Story 3 — Consistency, deletes and builder cues (P2)

**Goal**: deleting/moving never leaves broken links; links are visible in the builder.
**Independent test**: delete correct button / activity / group with linked buttons; rearrange buttons; check badges.

- [X] T022 [US3] In `BE/service/PageBlockService.java` `delete` (under `lockPage`): deleting a button removes it from its activity's `answerIds` and nulls `correctButtonId` if it was correct; deleting a group first unlinks its button children; deleting an activity leaves buttons untouched; layout save/ungroup never changes links
- [X] T023 [P] [US3] Integration tests `BET/ActivityLinkIntegrationTest.java`: delete correct button, delete linked group, delete activity (buttons survive), move linked button into/out of a group, layout save keeps links, 100-block limit counts activity and buttons
- [X] T024 [P] [US3] Builder cues: badge "Respuesta de una actividad" and the owning activity's name on linked button cards (`FE/components/admin/lessons/PageContentEditor.tsx` card rendering and `FE/components/admin/lessons/GroupBlockCard.tsx`); confirm button editing is unchanged for linked buttons
- [X] T025 [P] [US3] Add es/en/ro strings for the badge in `FE/i18n/locales/{es,en,ro}.ts`

## Phase 7: Polish

- [X] T026 Rewrite the "Page activities" section of `CLAUDE.md` (linked answers, `answerIds`, `activityId`, cleanup rules, V51) and note the supersession of the container model from spec 069
- [X] T027 Run `./gradlew build` in `back-end/` and `npm run lint && npm run build` in `front-end/`; fix findings
- [X] T028 Walk through `specs/074-linked-activity-answers/quickstart.md` in a running browser (link, play, leak check, deletes, non-playable) and fix defects

## Dependencies

- Phase 2 first. US1 (T007–T013) → US2 (T014–T019, needs T003/T006) → US4 (T020–T021) → US3 (T022–T025; T022 needs T007) → Polish.
- US3 backend (T022) and US4 test (T020) are independent of the front-end tasks.

## Parallel examples

- Phase 2: T003, T004, T005, T006 together after T002 is drafted.
- US1: T009 and T010 and T013 together once T007 lands.
- US3: T023, T024, T025 together after T022.

## Implementation strategy

MVP = Phase 2 + US1 + US2 + US4 (linking, visitor play and safe migration are one shippable unit, since V51 changes live data). US3 delivers cleanup and builder polish; ship together, but they can be reviewed separately.
