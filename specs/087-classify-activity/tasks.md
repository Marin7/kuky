---

description: "Task list for the Classify Activity Block"
---

# Tasks: Classify Activity Block

**Input**: Design documents from `/specs/087-classify-activity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end unit tests are included because sibling blocks have them (plan Testing section); the integration test runs in CI only (CLAUDE.md). No front-end test suite exists, so the front-end is verified manually in the browser per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root. `J` = `back-end/src/main/java/com/kuky/backend/lessons`, `T` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`. Model every task on the SORT activity of spec 086 (`Sort*`: BUTTON/TEXT/IMAGE item links via `requireItemLinks`, check + reveal, `SortProvider` sharing the `LinkedDragDropProvider` `DndContext` through `useDndMonitor`, portalled and scaled `DragOverlay` on slides) and MATCHING of spec 077 for per-item results. New in this feature: a **GROUP** is a linked block (role `CATEGORY`), group delete/ungroup unlinks the group itself, and an empty category group is rendered for visitors (research R2, R6, R7).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (teacher authoring), US2 (learner plays), US3 (page completion), US4 (teacher preview)

---

## Phase 1: Setup

- [X] T001 Add `back-end/src/main/resources/db/migration/V65__classify_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (V64 list `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP, ACTIVITY, FILL_ANSWER, DRAG_DROP_LINKED, MULTI_BLANK, MATCHING, FLIP_CARD, SORT` + `CLASSIFY`) and `lesson_page_blocks_group_no_nesting_check` (`type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT','CLASSIFY') OR parent_block_id IS NULL`), copying `V64__sort_blocks.sql`; header comment explains spec 087 (links GROUP categories + BUTTON/TEXT/IMAGE items in `content`; no data change; `lesson_page_published_blocks` has no type check)

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the pure content model, link rules and constants every story uses.

- [X] T002 Create `J/service/ClassifyContent.java` (pure, no Spring, like `SortContent`): constants `MAX_PROMPT_LENGTH=300`, `MAX_EXPLANATION_LENGTH=300`, `MIN_CATEGORIES=2`, `MAX_CATEGORIES=6`, `MIN_ITEMS=2`, `MAX_ITEMS=10`, `ITEM_TYPES=Set.of("BUTTON","TEXT","IMAGE")`; enum `Problem {FEW_CATEGORIES, FEW_ITEMS, UNASSIGNED_ITEM, EMPTY_CATEGORY, ITEM_IN_CATEGORY, IDENTICAL_ACROSS_CATEGORIES}`; `normalize(JsonNode)` → exactly `{prompt, explanation, categoryIds, items:[{id, categoryId}]}` (cleaned text like `SortContent`, explanation must be textual, distinct UUID strings across both lists, `categoryId` null or ∈ `categoryIds` (a `categoryId` outside `categoryIds` is normalized to `null`, never refused — FR-004); over 6 categories or 10 items → `ActivityFullException`, else `IllegalArgumentException` with Spanish messages); accessors `categoryIds`, `itemIds`, `categoryOf(stored, itemId)`, `explanation`; `without(stored, Set<UUID> removed)` (drop removed categories — their items keep the link with `categoryId` null — and removed items); `existingCategories(stored, pageBlocks)` (still GROUPs, teacher order); `existingItems(stored, pageBlocks)` (still an allowed type); `itemOrder(stored, pageBlocks)` (existing items in page reading order — reuse/extract the traversal of `SortContent.slotOrder`); `problems(stored, pageBlocks)` → `EnumSet<Problem>` per data-model.md (identity via `SortContent.itemKey`; `ITEM_IN_CATEGORY` when an item's `parentBlockId` ∈ the activity's categories); `isPlayable` ⇔ no problems; `check(stored, pageBlocks, List<String> assignments)` → `boolean[]` per item in `itemOrder` (throws `IllegalArgumentException` when null, wrong length, a null entry or not one of `existingCategories`); `revealAssignments(stored, pageBlocks)` → category id strings in `itemOrder`; `publicView(stored, pageBlocks)` → `{prompt, categoryIds, itemIds}`. Javadoc: limits mirrored in `FE/lib/pageBlocks.ts` (`CLASSIFY_*`) and problems in `FE/lib/classifyActivity.ts` — keep identical
- [X] T003 [P] Create `T/ClassifyContentTest.java` (pure JUnit): normalize keeps the whitelist shape and drops extra fields; a `categoryId` not in `categoryIds` becomes `null`; rejects non-UUID, repeated id (within and across lists), non-text explanation, prompt/explanation > 300; 7 categories or 11 items → `ActivityFullException`; empty draft valid; `without` for a removed item, a removed category (items become unassigned) and both; `existingCategories` ignores non-GROUP/missing ids; `itemOrder` follows reading order across top-level rows and group children (not list order); every `Problem` triggered on its own and none on a valid activity (incl. identical items in the same category = playable); `check` all right, some wrong, wrong length / null / unknown category → exception; `revealAssignments`; `publicView` has no `items`/`explanation`
- [X] T004 [P] Add the front-end mirror in `FE/lib/pageBlocks.ts`: `CLASSIFY_PROMPT_MAX_LENGTH=300`, `CLASSIFY_EXPLANATION_MAX_LENGTH=300`, `CLASSIFY_MIN_CATEGORIES=2`, `CLASSIFY_MAX_CATEGORIES=6`, `CLASSIFY_MIN_ITEMS=2`, `CLASSIFY_MAX_ITEMS=10`, `CLASSIFY_WRONG_TRIES_TO_REVEAL=3`, `CLASSIFY_ITEM_TYPES = ["BUTTON","TEXT","IMAGE"] as const`; types `ClassifyPublicContent {prompt, categoryIds?, itemIds?}`, `ClassifyItemLink {id, categoryId: string | null}`, `ClassifyContent` (admin: `explanation`, `categoryIds`, `items`), `ClassifyBlock`, `AdminClassifyBlock` added to the block unions; extend the link role type with `"CATEGORY"` and `"CLASSIFY_ITEM"` (also on GROUP blocks, which may now carry `activityId`/`activityRole`); `DEFAULT_CLASSIFY` (empty draft)
- [X] T005 [P] Create `FE/lib/classifyActivity.ts` (pure): `classifyCategoryName(group, index, t)` (plain text of the first TEXT child via the existing `plainText` in `FE/lib/sortActivity.ts`, or the first BUTTON's label, trimmed; else "Categoría N"); `classifyProblems(content, pageBlocks)` mirroring `ClassifyContent.problems` (reuse `sortItemKey`); `placeItem`/`unplaceItem` on a `Record<itemId, categoryId|null>`; `localClassifyCheck(content, itemIds, assignments)` and `localClassifyReveal(content, itemIds)` for the builder try-it and `localChecks`
- [X] T006 Extend `J/service/BlockLinks.java`: roles `CATEGORY` and `CLASSIFY_ITEM`; `linkMap` branch for `CLASSIFY` (`existingCategories` → CATEGORY, `existingItems` → CLASSIFY_ITEM); update the class Javadoc
- [X] T007 Extend `J/service/PageBlockService.java`: `TYPE_CLASSIFY` constant; `normalizeContent` → `ClassifyContent.normalize`; `create` refuses `parentId != null` for CLASSIFY (422, "Una actividad de clasificar solo puede estar en la página, no dentro de un grupo.") and runs `requireLinks`; `update` runs `requireLinks` for CLASSIFY; in `requireLinks` add a CLASSIFY branch: every category id must be a `GROUP` of this page ("Una categoría debe ser un grupo de esta página."), items go through `requireItemLinks`, and no category id may be linked by another activity (extend the taken-ids check to cover categories); include CLASSIFY `categoryIds` + item ids in `linkedIdsOf`; `unlink` applies `ClassifyContent.without` to CLASSIFY blocks
- [X] T008 Extend group removal in `J/service/PageBlockService.java`: `delete` of a GROUP unlinks `{group id} ∪ children` (today only the children); `ungroup` calls `unlink(pageId, Set.of(id))` before deleting the group; `adminOf` also loads the link map for `GROUP` blocks so a linked group's response carries `activityId` + `activityRole: "CATEGORY"` (`topLevelAdmin` already does via `toAdmin`)
- [X] T009 [P] Edit `J/service/PageLayout.java` (CLASSIFY cannot be a group child, next to `SORT`), `J/model/PageBlock.java` (`publicContent()` keeps only `{prompt}` for CLASSIFY; update Javadoc) and confirm `J/service/TheoryBlocks.java` does not allow CLASSIFY (whitelist — no change expected)
- [X] T010 [P] Extend `T/PageLayoutTest.java`, `T/PageBlockPublicContentTest.java` and `T/TheoryBlocksTest.java` with CLASSIFY cases (rejected in a group, public content `{prompt}` only, not allowed on theory pages)
- [X] T011 [P] Add CLASSIFY to the group-exclusion set wherever SORT is added to `Arrangement.noGroup` (`FE/lib/pageLayout.ts` / `FE/components/admin/lessons/PageContentEditor.tsx`, search `noGroup`)

**Checkpoint**: content model, link rules and constants ready; `./gradlew test --tests '*ClassifyContentTest'` passes.

---

## Phase 3: User Story 1 — Teacher builds a classify activity (Priority: P1) 🎯 MVP

**Goal**: the teacher adds the block, links groups as categories and buttons/text/images as items, assigns categories, saves, reloads, and deletes/ungroups blocks with correct cleanup.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 1.

- [X] T012 [US1] Confirm in `J/service/PageBlockService.java` that the page listing and `adminOf` tag linked GROUP blocks `CATEGORY` and linked BUTTON/TEXT/IMAGE blocks `CLASSIFY_ITEM` (from T006/T008) and that CLASSIFY admin content returns the full stored content; fix any gap in `toAdmin`
- [X] T013 [P] [US1] Add `FE/lib/pageBlocks.ts` API helpers `createClassifyBlock(pageId, content = DEFAULT_CLASSIFY)` and `updateClassifyBlock(id, content)` (same shape as `createSortBlock`/`updateSortBlock`)
- [X] T014 [US1] Create `FE/components/admin/lessons/ClassifyEditor.tsx`: instruction + explanation fields with counters; a `LinkedBlocksPicker` for categories (`max=CLASSIFY_MAX_CATEGORIES`, `numbered`, options = the page's GROUP blocks labelled with `classifyCategoryName`, up/down = category order); a `LinkedBlocksPicker` for items (`max=CLASSIFY_MAX_ITEMS`, options = BUTTON/TEXT/IMAGE blocks of the page, top level and in groups); for each linked item a Shadcn `Select` of its category (or "Sin categoría"); unlinking a category shows its items as "Sin categoría" (the server would null them anyway); Save/Cancel like `SortEditor`, handling `ACTIVITY_FULL` and 422 messages
- [X] T015 [P] [US1] Create `FE/components/admin/lessons/ClassifyBlockCard.tsx`: each category (name from `classifyCategoryName`) with its item labels, unassigned items, and a message per `classifyProblems` entry (incl. "an item sits inside a category group", "identical items in different categories"); Edit/Delete like `SortBlockCard`
- [X] T016 [US1] Edit `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de clasificar** button (top level only, hidden on theory lessons, like the other activity buttons), `saveClassify`, `renderClassify`, badge **Elemento de una actividad de clasificar** on linked items, include CLASSIFY in the block-type switches (labels, move/delete handling, `noGroup`); in `FE/components/admin/lessons/GroupBlockCard.tsx` show the badge **Categoría N de una actividad de clasificar** when the group has `activityRole === "CATEGORY"` (N from the activity's `categoryIds`), and keep the existing delete/ungroup flows (the server does the unlinking)
- [X] T017 [P] [US1] Add teacher i18n keys (`pageBlocks.addClassify`, `classifyLabel`, prompt/explanation labels, categories title, items title, category select + "Sin categoría", default category name "Categoría {{n}}", badges, one message per problem, full/error messages) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: teacher can author, reload, delete and ungroup with correct cleanup; `npm run lint && npm run build` pass.

---

## Phase 4: User Story 2 — Learner classifies the items and checks (Priority: P1)

**Goal**: the public lesson shows category groups as drop areas (empty ones too) and items draggable in place; learners place/move/return items, check, retry, reveal after 3 wrong checks; nothing stored; the assignments never in the JSON.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 2.

- [X] T018 [US2] Extend `J/dto/CheckAnswerRequest.java` with `List<String> assignments` (update the Javadoc list) and `J/dto/RevealAnswerResponse.java` with `List<String> assignments` (`@JsonInclude(NON_NULL)` kept; keep the existing convenience constructors compiling); update the `CheckAnswerResponse.java` Javadoc (`results` per item for CLASSIFY); pass `assignments` through `J/controller/LessonBlockCheckController.java`
- [X] T019 [US2] Extend `J/service/PageBlockService.java` check/reveal dispatch (published blocks only, `BlockSet.PUBLISHED`): `checkClassify` → 404 `PageBlockNotFoundException` when not playable, 422 from `ClassifyContent.check` on bad `assignments`, response `{correct, results, explanation?}` (explanation only when all right and non-empty); reveal branch → `RevealAnswerResponse` with `assignments = revealAssignments` and `explanation?`
- [X] T020 [US2] Extend `J/service/PublicPageAssembler.java`: for each playable CLASSIFY (per page, `samePage`) tag `existingCategories` with `activityId` + role `"CATEGORY"` and `existingItems` with role `"CLASSIFY_ITEM"`, and put `ClassifyContent.publicView` in `linkedPublic` (admin preview: full content merged with the derived `categoryIds`/`itemIds`); non-playable CLASSIFY → `hiddenActivities` (its groups/blocks untagged). Ensure top-level GROUP responses pass `activityOfButton`/`roleOf` for the group id (they already use `s.id()`); update the class Javadoc
- [X] T021 [P] [US2] Create `T/ClassifyBlockIntegrationTest.java` (CI Postgres, like `SortBlockIntegrationTest`): create/link/update/validation errors (category not a GROUP, item not BUTTON/TEXT/IMAGE, other page, already linked by another activity incl. a group, in group, theory, 7 categories, 11 items); delete of an item, delete of a category group (its children items removed, others unassigned), ungroup of a category group (unassigned), delete of the activity keeps blocks; update that drops a category from `categoryIds` → its items come back with `categoryId: null`; public lesson has no `items`/`explanation`, CLASSIFY content has `prompt`/`categoryIds`/`itemIds` (reading order), groups tagged `CATEGORY` (an empty one still present), items tagged `CLASSIFY_ITEM`; check right/wrong/422/404 (not playable, unpublished); reveal; non-playable hidden with blocks untagged; admin responses tag linked groups
- [X] T022 [P] [US2] Add `FE/lib/pageBlocks.ts` `checkClassify(blockId, assignments)` / `revealClassify(blockId)` and `classifyActions(blockId, content)` (server for public content, local via `FE/lib/classifyActivity.ts` when the content carries `items`), like `sortActions`
- [X] T023 [US2] Create `FE/components/lessons/ClassifyContext.tsx`: `ClassifyProvider` (page-level; `useHasClassifyProvider`; `standalone` prop brings its own `DndContext` for the builder preview) holding a block-by-id map of the page's items and per-activity state `{placement, selected, results, status, wrongTries, explanation}` initialised from `itemIds` (all unplaced); actions `selectItem(id)` (same id cancels), `activateCategory(groupId)` (places the selected item), `returnItem(id)`, `clearSelection`, `check`, `reveal` (places every item per the response, locks); joins the shared `DndContext` with `useDndMonitor` like `SortContext` — drop on a category of the same activity places, drop on the item's own outline returns it, elsewhere nothing; `DragOverlay` (item drawn with `SortItemContent`) portalled to `<body>` and scaled via `useSlideScale`; locked after `right`/`revealed`; `gone` via `isActivityGone` on 404; an `aria-live` region announcing "‹item› → ‹category› (n)"
- [X] T024 [US2] Create `FE/components/lessons/ClassifyItem.tsx`: while unplaced renders the block via `SortItemContent` (button keeps audio via `blockId`; text links inert; picture as usual), draggable, focusable `role="button"` with `aria-label` (label/alt or "Imagen N"), `aria-pressed` when selected, Enter/Space select, Escape clears; while placed renders a faded dashed outline of the same size that is droppable (return target) and activatable to return the item; right/wrong ring + icon after a check
- [X] T025 [US2] Create `FE/components/lessons/ClassifyCategoryFrame.tsx`: `GroupBlockFrame` with the group's own children (same rows as today's group rendering in `BlockRenderer`) followed by the items placed there in one wrapping row (`flex flex-wrap gap-2`, `flex-col` below `sm`; each via `SortItemContent`, draggable to another category, activatable to return, with its right/wrong mark), the frame a `useDroppable` target and a focusable `role="button"` (Enter/Space place the selected item) labelled with `classifyCategoryName` and its item count, a "Suelta aquí" hint while it holds no placed items, highlighted while an item is selected or dragged over it. Props: `categoryId`, `activityId`, `name` (from `classifyCategoryName`), optional `groupChildren` (the GROUP's children; omitted in the builder preview), so the frame does not depend on a page GROUP block
- [X] T026 [US2] Create `FE/components/lessons/ClassifyBlockView.tsx`: instruction, **Comprobar** (disabled until every item is placed, hidden once locked), feedback (correct / N items wrong), explanation when right/revealed, **Mostrar respuesta** after `CLASSIFY_WRONG_TRIES_TO_REVEAL` wrong checks, "Esta actividad ha cambiado" when gone; registers `classifyActions`
- [X] T027 [US2] Edit `FE/components/lessons/BlockRenderer.tsx`: wrap in `ClassifyProvider` inside `LinkedDragDropProvider` (next to `SortProvider`, passing the page blocks); in `BlockView` render BUTTON/TEXT/IMAGE with `activityRole === "CLASSIFY_ITEM"` as `ClassifyItem` and a GROUP with `activityRole === "CATEGORY"` as `ClassifyCategoryFrame` (before the empty-group `return null`; pass `groupChildren` = the group's `children`, rendered with today's group rows) only inside the provider; render `CLASSIFY` blocks as `ClassifyBlockView`; with `localChecks`, give the provider local actions; add CLASSIFY items to `blockLabels` if needed for the overlay/announcements
- [X] T028 [P] [US2] Add learner i18n keys (check, right/wrong feedback with count, reveal, item/category aria labels, placement announcement, "Suelta aquí", drag hint, changed activity) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: Scenario 2 passes in the browser (signed out), incl. keyboard-only, phone width and a slide page.

---

## Phase 5: User Story 3 — Classify counts toward page completion (Priority: P2)

**Goal**: signed-in learners need the classify activity done (right or revealed) before Continuar; it joins the page-level Comprobar.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 3.

- [X] T029 [P] [US3] Add `"CLASSIFY"` to `ACTIVITY_BLOCK_TYPES` in `FE/lib/pageProgress.ts` (update the header comment)
- [X] T030 [US3] In `FE/components/lessons/ClassifyBlockView.tsx` report completion with `useReportActivityDone` on right or revealed, and join the page-level check with `useMergedCheck(activityId, {ready: everyItemPlaced, done, busy}, submit)`; hide the own **Comprobar** when a `PageCheckProvider` is present, exactly like `SortBlockView`

**Checkpoint**: Continuar gating and the bottom Comprobar work with a classify activity plus another check-step activity on one page.

---

## Phase 6: User Story 4 — Teacher tries the activity before publishing (Priority: P3)

**Goal**: try-it preview in the builder and Vista previa behave like the public page.

**Independent Test**: [quickstart.md](quickstart.md) Scenario 4.

- [X] T031 [US4] Create `FE/components/admin/lessons/ClassifyPreview.tsx`: its own `ClassifyProvider standalone` with local actions; the categories as small labelled frames (`ClassifyCategoryFrame` with `categoryId`/`name` only (no `groupChildren`), named via `classifyCategoryName`) and the linked items as a compact row of `ClassifyItem`s; **Reiniciar** resets; shown inside `ClassifyBlockCard` only when the activity has no problems
- [X] T032 [US4] Verify Vista previa (`/panel/vista-previa/{pageId}`, `BlockRenderer localChecks`) gets the assembler's tagged draft and the local checker from T022/T027; fix any gap in `FE/routes/panel_.vista-previa.$pageId.tsx` if needed

**Checkpoint**: try-it and Vista previa feedback match the public page.

---

## Phase 7: Polish & Cross-Cutting

- [X] T033 [P] Add the **Classify activity** paragraph to `CLAUDE.md` Key implementation notes (block, content, GROUP categories + item links and roles, group delete/ungroup unlinking, empty category frames, playability problems, check/reveal contract, front-end files) and mention it in the `/lecciones/{id}` and `/panel` rows of Current pages; note in the **Page groups** paragraph that a group may be a classify category
- [X] T034 [P] Check that the `assignments` request/response fields and error codes in `specs/087-classify-activity/contracts/api.md` match the implemented `CheckAnswerRequest`/`RevealAnswerResponse`; fix the contract if they differ
- [X] T035 Run `cd back-end && ./gradlew build` and `cd front-end && npm run lint && npm run format && npm run build`; fix issues
- [ ] T036 Run all [quickstart.md](quickstart.md) scenarios in the browser (desktop, phone width, slide page, keyboard only) plus the regression section (unlinked empty groups stay invisible; matching, sort and other activities unchanged)

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T011)** → user stories.
- **US1 (Phase 3)** needs Foundational. **US2 (Phase 4)** needs Foundational; to try it end to end it needs an authored activity (US1 UI, or API calls). **US3** needs US2's `ClassifyBlockView`. **US4** needs US1's card and US2's provider and views.
- Within Foundational: T002 → T003; T002 → T006 → T007 → T008 (all in `BlockLinks`/`PageBlockService`); T004 → T005; T009/T010/T011 parallel after T002.
- Within US2: T018 → T019; T020 independent of T018/T019; T022 → T023 → T024/T025/T026 → T027.

## Parallel Examples

- Foundational: T003 (`ClassifyContentTest`), T004 (`pageBlocks.ts` mirror), T009 (`PageLayout`/`PageBlock`), T010 (tests), T011 (`noGroup`) once T002 exists; T005 after T004.
- US1: T013, T015, T017 alongside T012 (back-end) once T004/T005 are done.
- US2: T021 (integration test) and T022 (front-end API) while T019/T020 are written; T028 (i18n) any time.

## Implementation Strategy

1. **MVP** = Setup + Foundational + US1 + US2 (both P1): teachers author, learners play — validate Scenarios 1–2.
2. Add US3 (completion gating) → Scenario 3.
3. Add US4 (preview polish) → Scenario 4.
4. Polish: docs, full build, browser regression.
