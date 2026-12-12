---

description: "Task list for the Sort Activity Block"
---

# Tasks: Sort Activity Block

**Input**: Design documents from `/specs/086-sort-order-activity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end unit tests are included because sibling blocks have them (plan Testing section); the integration test runs in CI only (CLAUDE.md). No front-end test suite exists, so the front-end is verified manually in the browser per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root. `J` = `back-end/src/main/java/com/kuky/backend/lessons`, `T` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`. Model every task on the matching activity of spec 077 (`Matching*`: BUTTON/TEXT/IMAGE links, check + reveal, provider-scoped state) and the drag layer of spec 075 (`LinkedDragDropContext`: `@dnd-kit`, portalled and scaled `DragOverlay` on slides).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (teacher authoring), US2 (learner plays), US3 (page completion), US4 (teacher preview)

---

## Phase 1: Setup

- [X] T001 Add `back-end/src/main/resources/db/migration/V64__sort_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (V59 list `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP, ACTIVITY, FILL_ANSWER, DRAG_DROP_LINKED, MULTI_BLANK, MATCHING, FLIP_CARD` + `SORT`) and `lesson_page_blocks_group_no_nesting_check` (`type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT') OR parent_block_id IS NULL`), copying `V56__matching_blocks.sql`; header comment explains spec 086 (no data change; `lesson_page_published_blocks` has no type check)

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the pure content model, keys, link rules and constants every story uses.

- [X] T002 Add a pure `plainText(JsonNode doc)` helper (none exists; `visibleLength`/`hasVisibleText` only count) in `J/service/RichTextDocument.java` returning the visible text of a normalized document with whitespace collapsed and trimmed (paragraphs/list items/hard breaks become single spaces); unit cases in `T/RichTextDocumentTest.java`
- [X] T003 Create `J/service/SortContent.java` (pure, no Spring, like `MatchingContent`): constants `MAX_PROMPT_LENGTH=300`, `MAX_EXPLANATION_LENGTH=300`, `MIN_ITEMS=2`, `MAX_ITEMS=10`, `ITEM_TYPES=Set.of("BUTTON","TEXT","IMAGE")`; `normalize(JsonNode)` → exactly `{prompt, explanation, itemIds}` (cleaned text, explanation must be textual, distinct UUID strings; over 10 → `ActivityFullException`, else `IllegalArgumentException` with Spanish messages); `without(stored, Set<UUID> removed)`; `itemIds(stored)`, `explanation(stored)`; `existingItems(stored, pageBlocks)` (still present with an allowed type, list order); `slotOrder(stored, pageBlocks)` (existing items in page reading order: walk top-level blocks by `displayOrder`, expanding each GROUP's children by `displayOrder` at its place); `itemKey(PageBlock)` (`BUTTON:`+label, `TEXT:`+`RichTextDocument.plainText`, `IMAGE:`+imageId+`|`+alt); `isPlayable(stored, pageBlocks)` (≥ 2 existing items and ≥ 2 distinct keys); `shuffle(stored, pageBlocks, Random)` → list of block ids for the slots, a random permutation of the existing items that is never key-equal to the correct arrangement (rotate by one when it is); `check(stored, pageBlocks, List<String> order)` → `boolean[]` per slot comparing `itemKey(order[k])` with `itemKey(existing[k])`, throwing `IllegalArgumentException` when `order` is null, the wrong length or not a permutation of the existing items; `revealOrder(stored, pageBlocks)` (existing item ids, correct order); `publicView(stored, List<UUID> slotIds)` → `{prompt, slotIds}`. Javadoc: limits mirrored in `FE/lib/pageBlocks.ts` (`SORT_*`) and keys in `FE/lib/sortActivity.ts` — keep identical
- [X] T004 [P] Create `T/SortContentTest.java` (pure JUnit): normalize keeps the whitelist shape and drops extra fields; rejects non-UUID, repeated id, non-text explanation, prompt/explanation > 300; 11 items → `ActivityFullException`; empty draft valid; `without` drops ids; `slotOrder` follows reading order across top-level rows and group children (not list order); `itemKey` for each type (text formatting ignored, button vs text with same word differ); `isPlayable` (1 item, all keys equal, deleted item); `shuffle` over 1,000 seeded runs is always a permutation and never key-equal to correct (incl. duplicates such as `la, casa, la`); `check` right, wrong, interchangeable duplicates swapped = right, wrong length/unknown id/repeated id → exception; `revealOrder`; `publicView` has no `itemIds`/`explanation`
- [X] T005 [P] Create `FE/lib/sortActivity.ts` (pure): `sortItemKey(block)` mirroring `SortContent.itemKey` (with a `plainText` of the rich-text doc mirroring T002), `swapSlots(arrangement, a, b)`, `localSortCheck(itemIds, blocksById, order)` (per-slot booleans by key) and `localSortShuffle(itemIds, blocksById)` (never key-equal to correct; rotate by one) for the builder try-it and `localChecks`
- [X] T006 [P] Add the front-end mirror in `FE/lib/pageBlocks.ts`: `SORT_PROMPT_MAX_LENGTH=300`, `SORT_EXPLANATION_MAX_LENGTH=300`, `SORT_MIN_ITEMS=2`, `SORT_MAX_ITEMS=10`, `SORT_WRONG_TRIES_TO_REVEAL=3`, `SORT_ITEM_TYPES = ["BUTTON","TEXT","IMAGE"] as const`; types `SortPublicContent {prompt, slotIds?}`, `SortContent` (admin: `explanation`, `itemIds`), `SortBlock`, `AdminSortBlock` added to the block unions; extend the link role type with `"SORT"`; `DEFAULT_SORT` (empty draft); `sortMissing(content, pageBlocks)` returning what an incomplete activity lacks (`items` under 2 existing, `distinct` when all keys are equal)
- [X] T007 Extend `J/service/BlockLinks.java`: role `SORT`; `linkMap` branch for `SORT` using `SortContent.existingItems`; update the class Javadoc
- [X] T008 Extend `J/service/PageBlockService.java`: `TYPE_SORT` constant; `normalizeContent` → `SortContent.normalize`; `create` refuses `parentId != null` for SORT (422, same message as MATCHING) and runs link validation; `update` validates links for SORT; add a `requireSortLinks` (like `requireMatchingLinks`) — ids must be BUTTON/TEXT/IMAGE blocks of this page ("Un elemento debe ser un botón, un texto o una imagen de esta página.") and not linked to another activity; include SORT `itemIds` in `linkedIdsOf` (so other activities see them as taken); `unlink` applies `SortContent.without` to SORT blocks when blocks/groups are deleted
- [X] T009 [P] Edit `J/service/PageLayout.java` (SORT cannot be a group child, next to `MATCHING`), `J/model/PageBlock.java` (`publicContent()` keeps only `{prompt}` for SORT) and confirm `J/service/TheoryBlocks.java` does not allow SORT (whitelist — no change expected)
- [X] T010 [P] Extend `T/PageLayoutTest.java`, `T/PageBlockPublicContentTest.java` and `T/TheoryBlocksTest.java` with SORT cases (rejected in a group, public content `{prompt}` only, not allowed on theory pages)
- [X] T011 [P] Add SORT to the group-exclusion set wherever the other activities are added to `Arrangement.noGroup` (`FE/lib/pageLayout.ts` / `FE/components/admin/lessons/PageContentEditor.tsx`, search `noGroup`)

**Checkpoint**: content model, keys, link rules and constants ready; `./gradlew test --tests '*SortContentTest'` passes.

---

## Phase 3: User Story 1 — Teacher builds a sort activity (Priority: P1) 🎯 MVP

**Goal**: the teacher adds the block, links existing buttons/text/image blocks, sets their correct order, saves, reloads, moves and deletes blocks.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 1.

- [X] T012 [US1] Extend `PageBlockService.adminOf` (and the page listing) so linked BUTTON/TEXT/IMAGE blocks carry `activityId` + `activityRole: "SORT"` via `BlockLinks.linkMap` (as MATCHING's LEFT/RIGHT do) and SORT admin content returns the full stored content
- [X] T013 [P] [US1] Add `FE/lib/pageBlocks.ts` API helpers `createSortBlock(pageId, content = DEFAULT_SORT)` and `updateSortBlock(id, content)` (same shape as `createMatchingBlock`/`updateMatchingBlock`)
- [X] T014 [US1] Create `FE/components/admin/lessons/SortEditor.tsx`: instruction + explanation fields with counters, a `LinkedBlocksPicker` (`max=SORT_MAX_ITEMS`, options = BUTTON/TEXT/IMAGE blocks of the page not linked elsewhere) and the linked list in correct order with up/down and unlink buttons (position numbers shown); Save/Cancel like `MatchingEditor`, handling `ACTIVITY_FULL` and 422 messages
- [X] T015 [P] [US1] Create `FE/components/admin/lessons/SortBlockCard.tsx`: numbered labels in correct order and what is missing (via `sortMissing`), Edit/Delete like `MatchingBlockCard`
- [X] T016 [US1] Edit `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de ordenar** button (top level only, hidden on theory lessons, like the other activity buttons), `saveSort`, `renderSort`, badge **Posición N de una actividad de ordenar** on linked blocks (N from the activity's `itemIds`), include SORT in the block-type switches (labels, move/delete handling, `noGroup`)
- [X] T017 [P] [US1] Add i18n keys (`pageBlocks.addSort`, `sortLabel`, prompt/explanation labels, items title, move up/down/unlink, position badge, missing texts incl. "all items identical", full/error messages) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: teacher can author, reload and delete a sort activity; `npm run lint && npm run build` pass.

---

## Phase 4: User Story 2 — Learner arranges the items and checks (Priority: P1)

**Goal**: the public lesson shows the linked blocks shuffled among their own places; learners swap, check, retry, reveal after 3 wrong checks; nothing stored; the answer never in the JSON.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 2.

- [X] T018 [US2] Extend `J/dto/CheckAnswerRequest.java` with `List<String> order` (update the Javadoc list) and `J/dto/RevealAnswerResponse.java` with `List<String> order` (`@JsonInclude(NON_NULL)` kept); pass `order` through `J/controller/LessonBlockCheckController.java`
- [X] T019 [US2] Extend `J/service/PageBlockService.java` check/reveal dispatch (published blocks only, `BlockSet.PUBLISHED`): `checkSort` → 404 `PageBlockNotFoundException` when not playable, 422 from `SortContent.check` on a bad `order`, response `{correct, results, explanation?}` (explanation only when all right and non-empty); reveal branch → `RevealAnswerResponse` with `order = revealOrder` and `explanation?`
- [X] T020 [US2] Extend `J/service/PublicPageAssembler.java`: for each playable SORT (per page) compute `slots = slotOrder`, `shown = shuffle(…, ThreadLocalRandom.current())`, map slot block id → shown block; build each slot's `PageBlockResponse` (top level and group children) from the shown block's id/type/content with the slot block's `row` and parent, tagged `activityId` + `activityRole "SORT"`; SORT content = `publicView(stored, shown)` (admin preview: full content merged with `slotIds`); non-playable SORT → `hiddenActivities` (its blocks untagged in place). Update the class Javadoc
- [X] T021 [P] [US2] Create `T/SortBlockIntegrationTest.java` (CI Postgres, like `MatchingBlockIntegrationTest`): create/link/update/validation errors (wrong type, other page, already linked, in group, theory, 11 items); delete linked block/group cleans `itemIds`; public lesson has no `itemIds`/`explanation`, SORT content has `prompt` + `slotIds`, slot blocks keep their rows/groups and are tagged, arrangement never correct over repeated GETs; check right/wrong/duplicates/422/404 (not playable, unpublished); reveal; non-playable hidden with blocks untagged
- [X] T022 [P] [US2] Add `FE/lib/pageBlocks.ts` `checkSort(blockId, order)` / `revealSort(blockId)` and `sortActions(blockId, content, blocksById)` (server for public content, local via `FE/lib/sortActivity.ts` when the content carries `itemIds`), like `matchingActions`
- [X] T023 [US2] Create `FE/components/lessons/SortContext.tsx`: `SortProvider` (page-level; `useHasSortProvider`) holding a block-by-id map of slot blocks and per-activity state `{arrangement, selected, results, status, wrongTries, explanation}` initialised from `slotIds`; actions `select(slotIndex)` (second select swaps, same slot cancels), `swap(a,b)`, `clearSelection`, `check`, `reveal`; one `@dnd-kit` `DndContext` (PointerSensor with a 6 px activation distance only, as in `LinkedDragDropContext`; keyboard use is select-then-swap in `SortItem`, T024) where each slot is draggable + droppable and a drop on another slot of the same activity swaps; `DragOverlay` portalled to `<body>` and scaled on slides via `useSlideScale` exactly like `LinkedDragDropContext`; locked after `right`/`revealed`; `gone` via `isActivityGone` on 404
- [X] T024 [US2] Create `FE/components/lessons/SortItem.tsx`: renders the block currently in its slot (`ButtonBlockView` with `blockId` so audio still plays, `RichTextDocument` with links not navigating, `ImageBlockView`), focusable `role="button"` with `aria-label` "Posición k de N: <label/alt or Imagen N>", `aria-pressed` when selected, Enter/Space select/swap, Escape clears, right/wrong ring + icon after a check, an `aria-live` announcement on swap; draggable/droppable hooks from the provider
- [X] T025 [US2] Create `FE/components/lessons/SortBlockView.tsx`: instruction, **Comprobar** (always enabled until locked), feedback (correct / N positions wrong), explanation when right/revealed, **Mostrar respuesta** after `SORT_WRONG_TRIES_TO_REVEAL` wrong checks, "Esta actividad ha cambiado" when gone; registers `sortActions`
- [X] T026 [US2] Edit `FE/components/lessons/BlockRenderer.tsx`: wrap in `SortProvider` (next to `MatchingProvider`, passing the page blocks); in `BlockView` render BUTTON/TEXT/IMAGE with `activityRole === "SORT"` as `SortItem` only inside the provider; render `SORT` blocks as `SortBlockView`; with `localChecks`, give the provider local actions
- [X] T027 [P] [US2] Add learner i18n keys (check, right/wrong feedback with count, reveal, position aria label, swap announcement, drag hint, changed activity) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: Scenario 2 passes in the browser (signed out), incl. keyboard-only and a slide page.

---

## Phase 5: User Story 3 — Sort counts toward page completion (Priority: P2)

**Goal**: signed-in learners need the sort done (right or revealed) before Continuar; it joins the page-level Comprobar.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 3.

- [X] T028 [P] [US3] Add `"SORT"` to `ACTIVITY_BLOCK_TYPES` in `FE/lib/pageProgress.ts` (update the header comment)
- [X] T029 [US3] In `FE/components/lessons/SortBlockView.tsx` report completion with `useReportActivityDone` on right or revealed, and join the page-level check with `useMergedCheck(activityId, {ready: true, done, busy}, submit)`; hide the own **Comprobar** when a `PageCheckProvider` is present, exactly like `MatchingBlockView`

**Checkpoint**: Continuar gating and the bottom Comprobar work with a sort plus another check-step activity on one page.

---

## Phase 6: User Story 4 — Teacher tries the activity before publishing (Priority: P3)

**Goal**: try-it preview in the builder and Vista previa behave like the public page.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 4.

- [X] T030 [US4] Create `FE/components/admin/lessons/SortPreview.tsx`: its own `SortProvider` with local actions, slots = the linked blocks in correct order shuffled by `localSortShuffle`, rendered as a numbered row; a **Reiniciar** button reshuffles; used inside `SortBlockCard` (by design a compact row: FR-013; the in-place behaviour is verified in Vista previa, T031)
- [ ] T031 [US4] Verify Vista previa (`/panel/vista-previa/{pageId}`, `BlockRenderer localChecks`) uses the assembler's shuffled draft and the local checker from T022/T026; fix any gap in `FE/routes/panel_.vista-previa.$pageId.tsx` if needed

**Checkpoint**: try-it and Vista previa feedback match the public page.

---

## Phase 7: Polish & Cross-Cutting

- [X] T032 [P] Add the **Sort activity** paragraph to `CLAUDE.md` Key implementation notes (block, content, links/role, positions in reading order, server-side shuffle in `PublicPageAssembler`, check/reveal contract, keys, front-end files) and mention it in the `/lecciones/{id}` and `/panel` rows of Current pages
- [X] T033 [P] Check that the `order` request/response fields and error codes in `specs/086-sort-order-activity/contracts/api.md` match the implemented `CheckAnswerRequest`/`RevealAnswerResponse`; fix the contract if they differ
- [X] T034 Run `cd back-end && ./gradlew build` and `cd front-end && npm run lint && npm run format && npm run build`; fix issues
- [ ] T035 Run all [quickstart.md](quickstart.md) scenarios in the browser (desktop, phone width, slide page, keyboard only) plus the regression section; confirm the public lesson response has no cache headers

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T011)** → user stories.
- **US1 (Phase 3)** needs Foundational. **US2 (Phase 4)** needs Foundational; to try it end to end it needs an authored activity (US1 UI, or API calls). **US3** needs US2's `SortBlockView`. **US4** needs US1's card and US2's provider.
- Within Foundational: T002 → T003 → T004; T007 → T008 (both use `SortContent`); T005/T006/T009/T010/T011 parallel after T003.
- Within US2: T018 → T019; T020 independent of T018/T019; T022 → T023 → T024/T025 → T026.

## Parallel Examples

- Foundational: T004 (`SortContentTest`), T005 (`sortActivity.ts`), T006 (`pageBlocks.ts` mirror), T009 (`PageLayout`/`PageBlock`), T010 (tests), T011 (`noGroup`).
- US1: T013, T015, T017 alongside T012 (back-end) once T006 is done.
- US2: T021 (integration test) and T022 (front-end API) while T019/T020 are written; T027 (i18n) any time.

## Implementation Strategy

1. **MVP** = Setup + Foundational + US1 + US2 (both P1): teachers author, learners play — validate Scenarios 1–2.
2. Add US3 (completion gating) → Scenario 3.
3. Add US4 (preview polish) → Scenario 4.
4. Polish: docs, full build, browser regression.
