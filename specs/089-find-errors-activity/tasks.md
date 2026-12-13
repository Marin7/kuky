---

description: "Task list for the Find the Errors Activity Block"
---

# Tasks: Find the Errors Activity Block

**Input**: Design documents from `/specs/089-find-errors-activity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end unit tests are included because sibling blocks have them (plan Testing section); the integration test runs in CI only (CLAUDE.md). No front-end test suite exists, so the front-end is verified manually in the browser per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root. `J` = `back-end/src/main/java/com/kuky/backend/lessons`, `T` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`. Model every task on the matching activity of spec 077 (`Matching*`: BUTTON/TEXT/IMAGE links, click-to-select items, check + reveal, provider-scoped state) and on spec 086/087 (`Sort*`/`Classify*`: `requireItemLinks`, `SortContent.readingOrder`, the newest wiring of check/reveal, `PageCheckContext`). No drag-and-drop is involved.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (teacher authoring), US2 (learner plays), US3 (page completion), US4 (teacher preview)

---

## Phase 1: Setup

- [X] T001 Add `back-end/src/main/resources/db/migration/V66__find_errors_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (V65 list `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP, ACTIVITY, FILL_ANSWER, DRAG_DROP_LINKED, MULTI_BLANK, MATCHING, FLIP_CARD, SORT, CLASSIFY` + `FIND_ERRORS`) and `lesson_page_blocks_group_no_nesting_check` (`type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT','CLASSIFY','FIND_ERRORS') OR parent_block_id IS NULL`), copying `V65__classify_blocks.sql`; header comment explains spec 089 (no data change; `lesson_page_published_blocks` has no type check)

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the pure content model, link rules and constants every story uses.

- [X] T002 Create `J/service/FindErrorsContent.java` (pure, no Spring, like `SortContent`/`ClassifyContent`): constants `MAX_PROMPT_LENGTH=300`, `MAX_EXPLANATION_LENGTH=300`, `MAX_CORRECTION_LENGTH=100`, `MIN_ITEMS=2`, `MAX_ITEMS=20`, `ITEM_TYPES=SortContent.ITEM_TYPES`; `normalize(JsonNode)` → exactly `{prompt, explanation, items:[{id, wrong, correction}]}` (prompt/explanation cleaned like `SortContent`, explanation must be textual; `items` must be an array of objects; `id` distinct UUID string; `wrong` boolean, missing → false, non-boolean → 422; `correction` text cleaned with whitespace collapsed, ≤ 100, must be empty when `wrong` is false — Spanish `IllegalArgumentException` messages; over 20 items → `ActivityFullException("Una actividad de encontrar errores no puede tener más de 20 elementos.")`); `without(stored, Set<UUID> removed)`; `itemIds(stored)` (all linked ids, teacher order); `explanation(stored)`; `existingItems(stored, pageBlocks)` (still present with an allowed type, in page reading order via `SortContent.readingOrder`); `errorIds(stored, pageBlocks)` (existing items with `wrong`, reading order); `isPlayable(stored, pageBlocks)` (≥ 2 existing, ≥ 1 wrong, ≥ 1 correct); `check(stored, pageBlocks, List<String> selected)` → `boolean[]` per selected id (`true` ⇔ id is an existing wrong item), throwing `IllegalArgumentException` when `selected` is null, its size ≠ `errorIds.size()`, it has a duplicate, a non-UUID, or an id that is not an existing item; `corrections(stored, pageBlocks)` → `LinkedHashMap<String,String>` existing wrong id → non-empty correction, reading order; `publicView(stored, pageBlocks)` → `{prompt, errorCount, itemIds}`. Javadoc: identity not content (spec edge case); limits mirrored in `FE/lib/pageBlocks.ts` (`FIND_ERRORS_*`) — keep identical
- [X] T003 [P] Create `T/FindErrorsContentTest.java` (pure JUnit): normalize keeps the whitelist shape, defaults `wrong` to false, drops extra fields; rejects non-UUID, repeated id, non-boolean `wrong`, non-text explanation, prompt/explanation > 300, correction > 100, correction on an item not wrong; 21 items → `ActivityFullException`; empty draft valid; `without` drops ids with their mark; `existingItems`/`errorIds` follow reading order across rows and group children (not teacher order) and skip deleted or retyped blocks; `isPlayable` (1 item, no wrong, all wrong, deleted error); `check` right, partly wrong, two blocks with the same label where only one is wrong (identity), and null / wrong size / duplicate / unknown id → exception; `corrections` omits empty ones; `publicView` has `errorCount` and reading-order `itemIds`, no `items`/`explanation`
- [X] T004 [P] Create `FE/lib/findErrorsActivity.ts` (pure): `toggleMark(marked, id, errorCount)` → `{marked, capped}` (unmark always allowed; marking at the cap returns `capped: true` unchanged); `localFindErrorsCheck(content, existingIds, selected)` mirroring `FindErrorsContent.check` (`{correct, results, explanation?, corrections?}`); `localFindErrorsReveal(content, existingIds)`; `findErrorsProblems(content, pageBlocks)` returning what an incomplete activity lacks (`items` under 2 existing, `noError`, `noCorrect`) for the builder card
- [X] T005 [P] Add the front-end mirror in `FE/lib/pageBlocks.ts`: `FIND_ERRORS_PROMPT_MAX_LENGTH=300`, `FIND_ERRORS_EXPLANATION_MAX_LENGTH=300`, `FIND_ERRORS_CORRECTION_MAX_LENGTH=100`, `FIND_ERRORS_MIN_ITEMS=2`, `FIND_ERRORS_MAX_ITEMS=20`, `FIND_ERRORS_WRONG_TRIES_TO_REVEAL=3`, `FIND_ERRORS_ITEM_TYPES = ["BUTTON","TEXT","IMAGE"] as const`; types `FindErrorsPublicContent {prompt, errorCount?, itemIds?}`, `FindErrorsItem {id, wrong, correction}`, `FindErrorsContent` (admin: `explanation`, `items`), `FindErrorsBlock`, `AdminFindErrorsBlock` added to the block unions; extend the link role type with `"FIND_ITEM"`; `DEFAULT_FIND_ERRORS` (empty draft); extend the check/reveal response types with `corrections?: Record<string,string>` and `errorIds?: string[]`
- [X] T006 Extend `J/service/BlockLinks.java`: role `FIND_ITEM`; `linkMap` branch for `FIND_ERRORS` using `FindErrorsContent.existingItems`; update the class Javadoc
- [X] T007 Extend `J/service/PageBlockService.java`: `TYPE_FIND_ERRORS` constant; `normalizeContent` → `FindErrorsContent.normalize`; `create` refuses `parentId != null` ("Una actividad de encontrar errores solo puede estar en la página, no dentro de un grupo.") and runs `requireLinks`; `update` includes the type in the `requireLinks` list; `requireLinks` branch → `requireItemLinks(page, byId, selfId, FindErrorsContent.itemIds(normalized))`; add the type to `linkedIdsOf`; `unlink` applies `FindErrorsContent.without` to FIND_ERRORS blocks when blocks/groups are deleted
- [X] T008 [P] Edit `J/service/PageLayout.java` (FIND_ERRORS cannot be a group child, next to `SORT`/`CLASSIFY`), `J/model/PageBlock.java` (`publicContent()` keeps only `{prompt}` for FIND_ERRORS; update the Javadoc) and confirm `J/service/TheoryBlocks.java` does not allow it (whitelist — no change expected)
- [X] T009 [P] Extend `T/PageLayoutTest.java`, `T/PageBlockPublicContentTest.java` and `T/TheoryBlocksTest.java` with FIND_ERRORS cases (rejected in a group, public content `{prompt}` only, not allowed on theory pages)
- [X] T010 [P] Add FIND_ERRORS to the group-exclusion set wherever the other activities are added to `Arrangement.noGroup` (`FE/lib/pageLayout.ts` / `FE/components/admin/lessons/PageContentEditor.tsx`, search `noGroup`)

**Checkpoint**: content model, link rules and constants ready; `./gradlew test --tests '*FindErrorsContentTest'` passes.

---

## Phase 3: User Story 1 — Teacher builds a find-the-errors activity (Priority: P1) 🎯 MVP

**Goal**: the teacher adds the block, links existing buttons/text/image blocks, marks errors with optional corrections, saves, reloads, moves and deletes blocks.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 1.

- [X] T011 [US1] Check `PageBlockService.adminOf` (and the page listing) gives linked BUTTON/TEXT/IMAGE blocks `activityId` + `activityRole: "FIND_ITEM"` via `BlockLinks.linkMap` (as SORT does) and that the FIND_ERRORS admin content returns the full stored content; extend if a type list gates it
- [X] T012 [P] [US1] Add `FE/lib/pageBlocks.ts` API helpers `createFindErrorsBlock(pageId, content = DEFAULT_FIND_ERRORS)` and `updateFindErrorsBlock(id, content)` (same shape as `createSortBlock`/`updateSortBlock`)
- [X] T013 [US1] Create `FE/components/admin/lessons/FindErrorsEditor.tsx`: instruction + explanation fields with counters; a `LinkedBlocksPicker` (`max=FIND_ERRORS_MAX_ITEMS`, options = BUTTON/TEXT/IMAGE blocks of the page not linked elsewhere); `LinkedBlocksPicker` only links, unlinks and orders the blocks; below it, render a separate list (like the per-item category `Select` in `ClassifyEditor`) with, for each linked item in picker order, its label/thumbnail, an **Es un error** checkbox and, when checked, a correction input (≤ 100, counter); unchecking clears the correction; linking a block adds it as `{wrong: false, correction: ""}`, unlinking drops its entry; Save/Cancel like `SortEditor`, handling `ACTIVITY_FULL` and 422 messages
- [X] T014 [P] [US1] Create `FE/components/admin/lessons/FindErrorsBlockCard.tsx`: number of errors, each linked item with ✗ (error, plus its correction) or ✓, and what is missing (via `findErrorsProblems`), Edit/Delete like `SortBlockCard`
- [X] T015 [US1] Edit `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de encontrar errores** button (top level only, hidden on theory lessons, like the other activity buttons), save/render handlers, badge **Elemento de una actividad de encontrar errores** (+ **· error** when the item is marked wrong) on linked blocks, include FIND_ERRORS in the block-type switches (labels, move/delete handling, `noGroup`)
- [X] T016 [P] [US1] Add i18n keys (`pageBlocks.addFindErrors`, block label, prompt/explanation/correction labels, "Es un error", items title, unlink, badge + error suffix, missing texts "al menos 2 elementos" / "marca al menos un error" / "deja al menos un elemento correcto", full/error messages) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: teacher can author, reload and delete a find-the-errors activity; `npm run lint && npm run build` pass.

---

## Phase 4: User Story 2 — Learner finds the errors and checks (Priority: P1)

**Goal**: linked blocks are toggleable in place; marks capped at the error count; server check with per-mark results; reveal after 3 wrong checks; nothing stored; the answer never in the JSON.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 2.

- [X] T017 [US2] Extend `J/dto/CheckAnswerRequest.java` with `List<String> selected`, `J/dto/CheckAnswerResponse.java` with `Map<String,String> corrections` (keep `NON_NULL`; keep the existing short constructors), `J/dto/RevealAnswerResponse.java` with `List<String> errorIds` and `Map<String,String> corrections` (keep the existing constructors compiling); update the Javadocs; pass `selected` through `J/controller/LessonBlockCheckController.java` and the `PageBlockService.check` signature
- [X] T018 [US2] Extend `J/service/PageBlockService.java` check/reveal dispatch (published blocks only, `BlockSet.PUBLISHED`): `checkFindErrors` → 404 `PageBlockNotFoundException` when not playable, 422 from `FindErrorsContent.check`, response `{correct, results}` when any mark is wrong, `{correct: true, results, explanation?, corrections?}` when all are right (`corrections` null when empty); reveal branch → `errorIds`, `corrections?`, `explanation?`
- [X] T019 [US2] Extend `J/service/PublicPageAssembler.java`: for each playable FIND_ERRORS (per page) tag every `existingItems` id with `activityId` + `activityRole "FIND_ITEM"` (top level and group children, in place) and set its content to `FindErrorsContent.publicView` (admin preview: full content merged with `errorCount` and `itemIds`); non-playable → `hiddenActivities` (blocks untagged). Update the class Javadoc
- [X] T020 [P] [US2] Create `T/FindErrorsBlockIntegrationTest.java` (CI Postgres, like `SortBlockIntegrationTest`): create/link/update/validation errors (wrong type, typing box, other page, already linked to a sort, in group, theory, 21 items, correction on a correct item); deleting a linked block/group cleans `items`; public lesson has no `items`/`wrong`/`correction`/`explanation`, content has `prompt`, `errorCount`, reading-order `itemIds`, items tagged in place; check right / partly wrong (results only for selected) / same-label identity / 422 (size, duplicate, unknown) / 404 (not playable, unpublished draft change); reveal; non-playable hidden with blocks untagged
- [X] T021 [P] [US2] Add `FE/lib/pageBlocks.ts` `checkFindErrors(blockId, selected)` / `revealFindErrors(blockId)` and `findErrorsActions(blockId, content, existingIds)` (server for public content, local via `FE/lib/findErrorsActivity.ts` when the content carries `items`), like `sortActions`
- [X] T022 [US2] Create `FE/components/lessons/FindErrorsContext.tsx`: `FindErrorsProvider` (page-level; `useHasFindErrorsProvider`) with per-activity state `{marked, results, corrections, status, wrongTries, explanation, capHint}` and actions `toggle(id)` (uses `toggleMark`; changing a mark after a wrong check clears that item's result; sets `capHint` when capped), `check`, `reveal` (replaces `marked` with the revealed `errorIds`, clears `results`, so wrongly marked blocks end up unmarked), registration of `findErrorsActions`; locked after `right`/`revealed`; `gone` via `isActivityGone` on 404; `useFindErrorsItem(activityId, blockId)` for items
- [X] T023 [US2] Create `FE/components/lessons/FindErrorsItem.tsx` (modelled on `MatchingItem`): renders the block (`ButtonBlockView` with `blockId` so audio still plays, `RichTextDocument` with links not navigating, `ImageBlockView`; broken picture stays a clickable placeholder), wrapped in a focusable `role="button"` with `aria-pressed`, name = label / plain text / alt or "Imagen N", Enter/Space and click toggle, a visible marked ring, ✓/✗ ring + icon for checked marks, and the correction shown beside a wrong item once right/revealed; inert when locked
- [X] T024 [US2] Create `FE/components/lessons/FindErrorsBlockView.tsx`: instruction, "Encuentra N errores" line with marked count, polite live-region hint "Desmarca uno primero" when capped, **Comprobar** (disabled until marks = `errorCount`), feedback (right / "N marcas incorrectas"), explanation when right/revealed, **Mostrar respuesta** after `FIND_ERRORS_WRONG_TRIES_TO_REVEAL` wrong checks, "Esta actividad ha cambiado" when gone
- [X] T025 [US2] Edit `FE/components/lessons/BlockRenderer.tsx`: wrap in `FindErrorsProvider` (next to `ClassifyProvider`); in `BlockView` render BUTTON/TEXT/IMAGE with `activityRole === "FIND_ITEM"` as `FindErrorsItem` only inside the provider; render `FIND_ERRORS` blocks as `FindErrorsBlockView`; with `localChecks`, give the provider local actions
- [X] T026 [P] [US2] Add learner i18n keys (error count, marked count, cap hint, check, right/wrong feedback with count, reveal, correction label, item aria name fallback, changed activity) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: Scenario 2 passes in the browser (signed out), incl. keyboard-only, items inside a group and a slide page.

---

## Phase 5: User Story 3 — The activity counts toward page completion (Priority: P2)

**Goal**: signed-in learners need the activity done (right or revealed) before Continuar; it joins the page-level Comprobar.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 3.

- [X] T027 [P] [US3] Add `"FIND_ERRORS"` to `ACTIVITY_BLOCK_TYPES` in `FE/lib/pageProgress.ts` (update the header comment)
- [X] T028 [US3] In `FE/components/lessons/FindErrorsBlockView.tsx` report completion with `useReportActivityDone` on right or revealed, and join the page-level check with `useMergedCheck(activityId, {ready: marked.length === errorCount, done, busy}, submit)`; hide the own **Comprobar** when a `PageCheckProvider` is present, exactly like `SortBlockView`

**Checkpoint**: Continuar gating and the bottom Comprobar work with this activity plus another check-step activity on one page.

---

## Phase 6: User Story 4 — Teacher tries the activity before publishing (Priority: P3)

**Goal**: try-it preview in the builder and Vista previa behave like the public page.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 4.

- [X] T029 [US4] Create `FE/components/admin/lessons/FindErrorsPreview.tsx`: its own `FindErrorsProvider` with local actions, the linked blocks as a compact row of `FindErrorsItem`s plus a `FindErrorsBlockView`; a **Reiniciar** button resets; used inside `FindErrorsBlockCard` when the activity is playable
- [X] T030 [US4] Verify Vista previa (`/panel/vista-previa/{pageId}`, `BlockRenderer localChecks`) uses the assembler's draft shape and the local checker from T021/T025; fix any gap in `FE/routes/panel_.vista-previa.$pageId.tsx` if needed

**Checkpoint**: try-it and Vista previa feedback match the public page.

---

## Phase 7: Polish & Cross-Cutting

- [X] T031 [P] Add the **Find-the-errors activity** paragraph to `CLAUDE.md` Key implementation notes (block, content, links/role `FIND_ITEM`, identity judging, public `{prompt, errorCount, itemIds}`, check/reveal contract incl. results only for marked blocks, limits mirror, front-end files) and mention it in the `/lecciones/{id}` and `/panel` rows of Current pages
- [X] T032 [P] Check that `selected` / `corrections` / `errorIds` and error codes in `specs/089-find-errors-activity/contracts/api.md` match the implemented DTOs; fix the contract if they differ
- [X] T033 Run `cd back-end && ./gradlew build` and `cd front-end && npm run lint && npm run format && npm run build`; fix issues
- [X] T034 Run all [quickstart.md](quickstart.md) scenarios in the browser (desktop, phone width, slide page, keyboard only) plus the regression section

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T010)** → user stories.
- **US1 (Phase 3)** needs Foundational. **US2 (Phase 4)** needs Foundational; to try it end to end it needs an authored activity (US1 UI, or API calls). **US3** needs US2's `FindErrorsBlockView`. **US4** needs US1's card and US2's provider.
- Within Foundational: T002 → T003, T006 → T007 (both use `FindErrorsContent`); T004/T005/T008/T009/T010 parallel after T002.
- Within US2: T017 → T018; T019 independent of T017/T018; T021 → T022 → T023/T024 → T025.

## Parallel Examples

- Foundational: T003 (`FindErrorsContentTest`), T004 (`findErrorsActivity.ts`), T005 (`pageBlocks.ts` mirror), T008 (`PageLayout`/`PageBlock`), T009 (tests), T010 (`noGroup`).
- US1: T012, T014, T016 alongside T011 (back-end) once T005 is done.
- US2: T020 (integration test) and T021 (front-end API) while T018/T019 are written; T026 (i18n) any time.

## Implementation Strategy

1. **MVP** = Setup + Foundational + US1 + US2 (both P1): teachers author, learners play — validate Scenarios 1–2.
2. Add US3 (completion gating) → Scenario 3.
3. Add US4 (preview) → Scenario 4.
4. Polish: docs, full build, browser regression.
