# Tasks: Linked Drag-and-Drop Activity

**Input**: design documents in `specs/075-linked-drag-drop-activity/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md
**Tests**: requested by the brief (content unit tests, integration tests for link/unlink/delete/leak), so included.

Paths: back-end `back-end/src/main/java/com/kuky/backend/lessons/` (written `BE/`), tests `back-end/src/test/java/com/kuky/backend/lessons/` (`BET/`), migrations `back-end/src/main/resources/db/migration/`, front-end `front-end/src/` (`FE/`). Block type id: `DRAG_DROP_LINKED`; roles `ITEM` / `TARGET`.

## Phase 1: Setup

- [X] T001 Re-read the code paths to anchor edits (no edits): `BE/service/{ActivityContent,DragDropContent,PageBlockService,PageLayout,LessonPageService}.java`, `BE/model/PageBlock.java`, `BE/controller/LessonBlockCheckController.java`, `FE/lib/{pageBlocks,pageLayout,dragDropPlacement}.ts`, `FE/components/lessons/{BlockRenderer,ActivityContext,ButtonBlockView,TextInputBlockView,DragDropBlockView}.tsx`, `FE/components/admin/lessons/{PageContentEditor,ActivityBlockCard,ActivityDetailsEditor,ActivityAnswersPicker,DragDropBlockCard}.tsx`

## Phase 2: Foundational (blocks all stories)

- [X] T002 Create migration `back-end/src/main/resources/db/migration/V52__linked_drag_drop_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (add `'DRAG_DROP_LINKED'`) and `lesson_page_blocks_group_no_nesting_check` (add it to the always-top-level list); same style as V49
- [X] T003 [P] Create `BE/service/LinkedDragDropContent.java` (pure, no Spring): `normalize(JsonNode, ...)` returning exactly `{prompt, explanation, itemIds, targets:[{id, acceptedIds}]}` (prompt/explanation 0–300 cleaned like `ActivityContent`; ids as distinct UUID strings, ≤ 10 items / ≤ 10 targets → `ActivityFullException`, ≤ 10 accepted each, each accepted ∈ itemIds, id not repeated across items and targets, else `IllegalArgumentException` → 422); accessors `itemIds`, `targetIds`, `acceptedIds(stored, targetId)`, `explanation`; `existingItems/existingTargets(stored, pageBlocks)`; `isPlayable(stored, pageBlocks)`; `matches(stored, pageBlocks, placements)` (per-target accepted, no item used twice); `publicView(stored, pageBlocks)` built from scratch = `{prompt, targetIds}`; constants `MAX_ITEMS`, `MIN_ITEMS`=2, `MAX_TARGETS`, `MAX_ACCEPTED`
- [X] T004 [P] Change `BE/exception/ActivityFullException.java` to accept a message (keep the no-arg constructor with the 074 message) and use it from T003; confirm `GlobalExceptionHandler` still maps it to `409 ACTIVITY_FULL`
- [X] T005 [P] Create `BE/service/BlockLinks.java` (pure): `record Link(UUID activityId, Role role)` with `Role {ANSWER, ITEM, TARGET}`; `linkMap(Collection<PageBlock>)` → `Map<UUID, Link>` over `ACTIVITY.answerIds` (existing buttons only) and `DRAG_DROP_LINKED` items/targets (existing blocks of the right type only); make `ActivityContent.linkMap` delegate or remove it and update its callers
- [X] T006 [P] Add `activityRole` (String, `NON_NULL`) to `BE/dto/PageBlockResponse.java` and `BE/dto/PageBlockAdminResponse.java`; update every constructor call site (`LessonPageService`, `PageBlockService.toAdmin`) with `null` for now
- [X] T007 [P] Write `BET/LinkedDragDropContentTest.java`: defaults and trimming, > 10 items / > 10 targets → `ActivityFullException`, duplicate ids, accepted not in items → 422, bad UUID, empty draft valid, playable rules (needs ≥ 2 items, ≥ 1 target, every target accepted), `matches` (right, wrong, empty entry, repeated item wrong, unknown id wrong), `publicView` has only `prompt` + `targetIds`
- [X] T008 [P] Mirror the model in `FE/lib/pageBlocks.ts`: add `DRAG_DROP_LINKED` to the block type union with admin content `{prompt, explanation, itemIds, targets}` and public content `{prompt, targetIds}`; add `activityRole?: "ITEM" | "TARGET"` next to `activityId?` on BUTTON and TEXT_INPUT blocks; export `LINKED_DRAG_DROP_*` limits identical to the server (`PROMPT_MAX` 300, `EXPLANATION_MAX` 300, `MAX_ITEMS` 10, `MIN_ITEMS` 2, `MAX_TARGETS` 10, `MAX_ACCEPTED` 10); `checkLinkedDragDrop(blockId, placements)` (POST `{placements}`) and `linkedDragDropChecker(blockId, content)` (server for public content, local compare when the content carries `targets`, also rejecting a repeated item)
- [X] T009 [P] Add i18n keys for es/en/ro in `FE/i18n/locales/{es,en,ro}.ts` under `pageBlocks`: block name, add-button label ("Añadir actividad de arrastrar con bloques"), item/target badges ("Elemento de una actividad" / "Destino de una actividad"), editor labels (instruction, explanation, items, targets, accepted items, "drop here", pick/unlink/move strings), missing-requirement hints, same-item-needed warning, live-region messages for place/remove

**Checkpoint**: content model, link map, constraints and front-end types agreed on both sides; unit tests green.

## Phase 3: User Story 1 — Teacher links existing blocks (P1) 🎯 MVP

**Goal**: add the activity, link 2–10 buttons as items and 1–10 text boxes as targets, set accepted items; blocks keep their layout position.
**Independent Test**: via the API/builder, create buttons, text boxes and the activity; `PUT` links; blocks already linked elsewhere are refused; rearranging keeps links.

- [X] T010 [US1] In `BE/service/PageBlockService.java` add `TYPE_DRAG_DROP_LINKED`; `normalizeContent` dispatches to `LinkedDragDropContent.normalize` (empty draft allowed on create, like `ACTIVITY`); `create` rejects `parentId` for it with the "solo en la página" 422 and runs the link checks
- [X] T011 [US1] Generalize link validation in `PageBlockService` (`requireLinks`): for `ACTIVITY` and `DRAG_DROP_LINKED` every referenced id must be a block of this page of the right type (`BUTTON` for answers/items, `TEXT_INPUT` for targets) and absent from `BlockLinks.linkMap` of the *other* activities of **either** kind (excluding the block being saved); wire it into `create` and `update` under the page lock
- [X] T012 [US1] In `BE/service/PageLayout.java` add `DRAG_DROP_LINKED` to the types refused as group children; extend `BET/PageLayoutTest.java` (linked activity in a group → 422; a linked button/text box in a group is fine)
- [X] T013 [US1] Tag admin reads: in `PageBlockService.topLevelAdmin/adminOf/toAdmin` use `BlockLinks.linkMap` to set `activityId` and `activityRole` on linked `BUTTON` and `TEXT_INPUT` blocks (children of groups included); keep the ACTIVITY answer role mapped to `null`/`ANSWER` as the 074 contract expects
- [X] T014 [P] [US1] Create `BET/LinkedDragDropBlockIntegrationTest.java` (CI Postgres, follow `ActivityBlockIntegrationTest` setup): create activity, link items/targets (one block inside a group), set accepted; refuse non-button item, non-text-box target, other-page block, block linked to a `DRAG_DROP_LINKED` and to an `ACTIVITY`, 11th item/target (409), accepted ∉ items (422), activity with `parentId` (422), activity in `groups` of layout (422), theory page (422); layout rearrangement keeps links
- [X] T015 [P] [US1] Create `FE/components/admin/lessons/LinkedBlocksPicker.tsx`: generic picker for one role — lists page blocks of a given type not linked to any activity (or already in this one), shows labels (button label / text box label or placeholder), add, unlink and up/down reorder, enforces the max
- [X] T016 [US1] Create `FE/components/admin/lessons/LinkedDragDropEditor.tsx`: instruction, explanation, items picker, targets picker, and per-target accepted-items checkboxes (only linked items; ≤ 10); saves one content `PUT` like `ActivityDetailsEditor`; warns (no block) when two targets can only accept the same single item; surfaces 409/422 messages
- [X] T017 [US1] In `FE/components/admin/lessons/PageContentEditor.tsx` add **Añadir actividad de arrastrar con bloques** (top level only, theory pages hide it), create an empty draft and open `LinkedDragDropEditor`; add the type to `Arrangement.noGroup` (`FE/lib/pageLayout.ts` callers) so it is never dropped into a group; pass the page's blocks (including group children) to the picker
- [X] T018 [US1] Create `FE/components/admin/lessons/LinkedDragDropBlockCard.tsx` minimal version (title, linked labels, edit/delete/move controls) wired into the editor's block list; full missing-hints and preview come in US4

**Checkpoint**: teacher can build and save a linked activity; links survive rearranging.

## Phase 4: User Story 2 — Visitor drags buttons onto text boxes (P1)

**Goal**: public lesson plays the activity with the linked blocks wherever they are; server-side check; no secrets.
**Independent Test**: signed-out visitor drags (mouse/touch/keyboard), Comprobar disabled until full, right/wrong feedback, reload resets; JSON has no accepted items/explanation.

- [X] T019 [US2] In `BE/model/PageBlock.java` make `publicContent()` return `{prompt}` for `DRAG_DROP_LINKED` (never `viewContent()`); in `BE/service/LessonPageService.java#getLessonView` compute the playable linked activities (`LinkedDragDropContent.isPlayable`), leave non-playable ones out, put their `targetIds` (existing targets, in order) into the public content, and set `activityId` + `activityRole` (`ITEM`/`TARGET`) on their linked buttons/text boxes (top level and group children); non-playable activities' blocks stay untagged
- [X] T020 [US2] In `PageBlockService.check` dispatch `DRAG_DROP_LINKED` to a new `checkLinkedPlacements`: 404 if not playable; `placements` null or length ≠ existing targets → 422; `LinkedDragDropContent.matches` (accepted per target by id, repeated item = wrong, empty/unknown = wrong); explanation only when right and non-empty; `reveal` stays 404 (existing check on type); document in `BE/controller/LessonBlockCheckController.java` javadoc
- [X] T021 [P] [US2] Extend `BET/PageBlockPublicContentTest.java` (public content of the new type has only `prompt`; accepted ids/explanation/itemIds absent) and `BET/LinkedDragDropBlockIntegrationTest.java` (public lesson: playable shows activity + tagged blocks incl. one in a group; non-playable hidden and blocks untagged; check right/wrong/length 422/404/repeated item wrong; explanation only when right; JSON leak assertions on `acceptedIds`, `itemIds`, `explanation`)
- [X] T022 [US2] Create `FE/components/lessons/LinkedDragDropContext.tsx`: `LinkedDragDropProvider` with one `DndContext` (`PointerSensor` distance 6, silent announcements like `DragDropBlockView`) and state per `activityId`: `{placements (aligned to targetIds), selectedItemId, status idle|checking|wrong|correct, failed}`; actions `select`, `placeOn(targetId)`, `clearTarget(targetId)`, `check()`; reuse `emptyPlacements/placeChip(…, false)/removeFromBlank/isComplete` from `FE/lib/dragDropPlacement.ts`; `useLinkedDragDrop(activityId)` returns `null` outside a provider; a drop onto another activity's target is ignored; state resets when `targetIds` change
- [X] T023 [P] [US2] Create `FE/components/lessons/LinkedItemButton.tsx`: renders the button through `ButtonBlockView` as a draggable (`useDraggable`, `touch-none`, drag id `item:{activityId}:{id}`), click selects/deselects, `aria-pressed` for selected, shown as placed (dimmed, still focusable) when its item sits in a target; disabled when locked
- [X] T024 [P] [US2] Create `FE/components/lessons/LinkedTargetBox.tsx`: droppable (`useDroppable`, id `target:{activityId}:{id}`) box that keeps the text box's own label as a caption, shows the placed item's text or the "drop here" hint, highlights on hover/over; click places the selected item, else empties a filled target; never a typing field; `role="button"`/keyboard Enter/Space; wrong/right ring after a check
- [X] T025 [US2] Create `FE/components/lessons/LinkedDragDropBlockView.tsx`: prompt (if any), **Comprobar** (disabled until every target is filled or while checking/locked), feedback (right/wrong/failed) and explanation in the activity block, live region for place/remove messages; takes state from `useLinkedDragDrop`
- [X] T026 [US2] Wire `FE/components/lessons/BlockRenderer.tsx`: wrap the page in `LinkedDragDropProvider` (inside `ActivityProvider`); `BlockView` renders `DRAG_DROP_LINKED` via `LinkedDragDropBlockView`, a BUTTON with `activityRole === "ITEM"` via `LinkedItemButton`, a TEXT_INPUT with `activityRole === "TARGET"` via `LinkedTargetBox`; blocks without role (or outside a provider) behave as today; also check `FE/routes` lesson page and any other renderer of `BlockRenderer` still compile

**Checkpoint**: P1 stories done — end-to-end MVP playable.

## Phase 5: User Story 3 — Links stay consistent (P2)

**Goal**: deleting/moving blocks never leaves dangling links or deletes unrelated blocks.
**Independent Test**: delete linked item, target, group with linked blocks, the activity; inspect content and remaining blocks.

- [X] T027 [US3] Generalize `PageBlockService.unlink(pageId, removedIds)`: for `DRAG_DROP_LINKED` remove ids from `itemIds`, from every `acceptedIds`, and drop `targets` entries whose id is removed, writing the normalized content back; keep the 074 behaviour for `ACTIVITY`; call it when deleting a `BUTTON`, a `TEXT_INPUT`, or a `GROUP` (collect all its children ids first, before the FK cascade)
- [X] T028 [P] [US3] Add integration tests to `BET/LinkedDragDropBlockIntegrationTest.java`: delete item → gone from items and accepted lists; delete target → entry gone; delete group holding linked blocks → unlinked; delete activity → blocks remain and are ordinary (public JSON untagged); delete leaving < 2 items → activity hidden publicly; ungroup/move/layout save leave links untouched
- [X] T029 [P] [US3] Handle stale references in the builder: after a block delete or reload, `LinkedDragDropEditor` and the card ignore ids missing from the page and the picker refreshes its candidates (`FE/components/admin/lessons/LinkedDragDropEditor.tsx`, `PageContentEditor.tsx`)

## Phase 6: User Story 4 — Builder guidance and preview (P2)

**Goal**: badges on linked blocks, missing-requirement hints and a try-it preview on the card.
**Independent Test**: build an incomplete activity, read hints, complete it, try the preview.

- [X] T030 [US4] Expand `FE/components/admin/lessons/LinkedDragDropBlockCard.tsx`: lists item and target labels, what is missing (fewer than 2 items, no target, a target without accepted item) using the same playable rule as the server (`FE/lib/pageBlocks.ts` helper `isLinkedDragDropPlayable`), and a try-it preview
- [X] T031 [US4] Create the preview in `FE/components/admin/lessons/LinkedDragDropPreview.tsx`: self-contained mini layout (chips + target boxes) with its own `DndContext` (kept apart from the builder's arrangement context), exclusive placement helpers, **Comprobar** with the local `linkedDragDropChecker`, same feedback/explanation text as the public view
- [X] T032 [P] [US4] In `FE/components/admin/lessons/PageContentEditor.tsx` show the badges **Elemento de una actividad** / **Destino de una actividad** (naming the activity, reusing the 074 badge markup near the existing `activityId` badge) on linked BUTTON and TEXT_INPUT cards, including those inside groups

## Phase 7: Polish & cross-cutting

- [X] T033 [P] Update `CLAUDE.md`: new "Linked drag-and-drop activity" note under Key implementation notes (type, content shape, link rules, public wiring, check contract, exclusivity, V52), mention it in the `/lecciones/{id}` and `/panel` rows
- [X] T034 [P] Make `specs/075-linked-drag-drop-activity/contracts/api.md` the reference noted in `CLAUDE.md`, and append the contract changes to the repo-level `contracts/api.md` if the project keeps one (check path before editing)
- [X] T035 Run `./gradlew build` (unit tests) in `back-end/` and `npm run lint && npm run build` in `front-end/`; fix findings
- [X] T036 Run the quickstart (`specs/075-linked-drag-drop-activity/quickstart.md`) in the browser preview: link flow, mouse and touch drag, keyboard select-then-activate, undo by activating a filled target, leak check, deletes, non-playable, regression of `DRAG_DROP` and `ACTIVITY`

## Dependencies & Execution Order

- Phase 1 → Phase 2 (T002–T009; T003–T009 are mutually parallel except T004 before T003 compiles, T005/T006 before T013/T019) → Phases 3–6 → Phase 7.
- **US1** needs Phase 2. **US2** needs Phase 2 and the saved content from US1 (T010–T011, T013) but its front-end tasks (T022–T025) can start after T008/T009 in parallel with US1 back-end. **US3** needs T011/T013. **US4** needs T016/T018 and T022-style helpers (T031 reuses `dragDropPlacement.ts`, no dependency on the provider).
- T017 depends on T016; T018 on T015/T016 for the editor wiring; T026 depends on T022–T025.

## Parallel examples

- Phase 2: T003, T005, T007, T008, T009 together (different files); then T004/T006.
- US1: T014 (tests) with T015 (picker) while T010–T013 land.
- US2: T023 and T024 together; T021 alongside T022.

## Implementation strategy

1. **MVP** = Phases 1–4 (US1 + US2): teachers build the activity, visitors play it, no leaks. Verify with T036 before continuing.
2. Add US3 (consistency) then US4 (hints, preview, badges); both are independently testable.
3. Finish with docs, builds and the browser walk-through.
