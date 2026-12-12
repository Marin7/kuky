# Research: Sort Activity Block (spec 086)

No `NEEDS CLARIFICATION` remained in the Technical Context; the decisions below settle the open design points of the spec against the existing linked-activity code (specs 074–077).

## R1 — Storage: links in JSONB, no new table or column

- **Decision**: new block type `SORT`; `content` = `{prompt, explanation, itemIds}` where `itemIds` is the correct order. Flyway `V64__sort_blocks.sql` only widens `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`. `lesson_page_published_blocks` has no type check (V58), so nothing else changes.
- **Rationale**: identical to MATCHING/DRAG_DROP_LINKED; publish/discard, block limit, deletion and the teacher endpoints work unchanged.
- **Alternatives**: a link table (rejected — no other activity has one; links already validated under the page lock in `PageBlockService.requireLinks`).

## R2 — What "position" means

- **Decision**: positions are the places of the activity's **existing** linked blocks in **page reading order** — top-level blocks by `display_order`, a group's children (by their `display_order`) at the group's place. This is exactly the order `PageBlockRepository.findByPage/findByLesson` already return once groups are expanded in place. Correct arrangement: position k holds `existing(itemIds)[k]`.
- **Rationale**: the teacher controls both where the slots are (layout) and what goes in them (list), independently; moving blocks never changes links (FR-004).
- **Alternatives**: correct order = the order blocks are placed (rejected — the placement itself would then *be* the answer, leaking it through the layout).

## R3 — Hiding the answer while blocks stay in place

- **Decision**: the server shuffles **which block is shown in which slot** when it assembles the page (`PublicPageAssembler.blocksByPage`): for each playable SORT, the existing linked blocks (in reading order) are permuted randomly (`ThreadLocalRandom`), and each slot's `PageBlockResponse` carries the *shown* block's id/type/content with the *slot's* `row` and parent. If the permutation is content-equal to the correct arrangement, it is rotated by one (always different unless every item is interchangeable, which is non-playable). The SORT block's public content is `{prompt, slotIds}` — `slotIds` = the ids of the blocks as initially shown, in slot order (not secret: random).
- **Rationale**: since the teacher will usually place blocks already in the right order, sending the original layout would reveal the answer (FR-008, SC-004). Shuffling server-side keeps the public JSON answer-free and needs no client secret.
- **Alternatives**: client-side shuffle (rejected — original placement would still be in the JSON); a separate public list with obfuscated ids (rejected — more machinery than permuting responses).
- **Note**: the public lesson response must not be cached across visitors; `LessonViewController` sets no cache headers today — keep it that way (verify in quickstart).

## R4 — Check / reveal contract

- **Decision**: extend the existing public `POST /api/v1/lesson-page-blocks/{id}/check` with `{order:[blockId,…]}` (block shown in each slot, slot order); must be a permutation of the existing items (else 422). Returns `{correct, results:[bool per slot], explanation?}`. Extend `POST …/reveal` with `RevealAnswerResponse.order` (existing items in correct order) + `explanation?`.
- **Rationale**: same dispatch-by-type the other activities use; `CheckAnswerResponse.results` already exists (`NON_NULL`).

## R5 — Interchangeable items

- **Decision**: pure `SortContent.itemKey(block)`: `BUTTON:` + label, `TEXT:` + plain visible text (whitespace collapsed; formatting ignored), `IMAGE:` + imageId + `|` + alt. Type-qualified (a button "la" and a text "la" are not interchangeable). Results per slot compare keys, not ids. Mirrored in `lib/pageBlocks.ts` for the builder's local preview check — keep identical.
- **Rationale**: spec edge case "la" twice; image identity is the library picture.

## R6 — Interaction: swapping

- **Decision**: page-level `SortProvider` (`components/lessons/SortContext.tsx`, inside `BlockRenderer`) holds, per activity, `arrangement: string[]` (block id shown per slot, initialised from `slotIds`), `selected`, marks, status, wrong tries. A slot is rendered by `SortItem` (looks up the block to show from a provider-held id→block map). Dragging uses the existing `@dnd-kit/core` (each slot draggable + droppable; drop on another slot of the same activity swaps). Click/Enter/Space selects, a second slot swaps, the same slot cancels, Escape clears. `DragOverlay` portalled and scaled on slides, exactly like `LinkedDragDropContext`.
- **Rationale**: scattered slots make "shift the rest" meaningless (spec Assumptions); no new dependency. No dnd-kit `KeyboardSensor`: no other activity uses one, and two keyboard models would conflict.

## R7 — Page completion and page-level Comprobar

- **Decision**: add `SORT` to `ACTIVITY_BLOCK_TYPES` (`lib/pageProgress.ts`); `SortBlockView` reports done via `useReportActivityDone` (correct or revealed) and joins `useMergedCheck` with `ready: true` (any arrangement can be checked).

## R8 — Builder

- **Decision**: **Añadir actividad de ordenar** (top level, not theory) → `SortEditor` (instruction, `LinkedBlocksPicker` for BUTTON/TEXT/IMAGE, max 10, up/down to set the correct order, explanation); `SortBlockCard` (items in correct order, what is missing incl. "all items identical"); try-it `SortPreview` (own provider, local check, client shuffle). Linked blocks badge: **Posición N de una actividad de ordenar**. `Arrangement.noGroup`, `PageLayout` and `TheoryBlocks` exclude SORT.
