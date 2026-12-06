# Research: Linked Drag-and-Drop Activity

## R1 — New block type vs. a layout inside `DRAG_DROP`
- **Decision**: new type `DRAG_DROP_LINKED` (V52).
- **Rationale**: `DragDropContent` is organised around `___` blanks, pictures, a bank and `bankReusable`; a third layout would add branches to normalize, publicView, matches, isPlayable, the editor, the view and the card. A separate pure content class with its own tests stays small and leaves existing activities provably untouched (SC-005).
- **Alternatives**: layout flag inside `DRAG_DROP` (rejected: branching everywhere, risk to existing data); reusing `ACTIVITY` with a mode (rejected: its content is single-answer by design).

## R2 — Where links live
- **Decision**: only in the activity's JSONB content (`itemIds`, `targets[].id`), enforced under the page row lock — exactly as spec 074.
- **Rationale**: no schema change, edits stay one atomic `PUT`, uniqueness/cleanup logic already exists for 074 and is generalized.
- **Alternatives**: `activity_id` column on blocks (rejected: migration + two sources of truth; 074 rejected it too).

## R3 — Cross-kind uniqueness ("one block, one activity of any kind")
- **Decision**: `BlockLinks.linkMap(pageBlocks)` computes `blockId → (activityId, role)` over `ACTIVITY.answerIds` and `DRAG_DROP_LINKED.itemIds/targets`; `requireLinks` for either kind rejects ids present in the map under another activity (422).
- **Rationale**: single scan, already O(blocks) on every admin read.

## R4 — Public wiring and secrecy
- **Decision**: linked blocks carry `activityId` + `activityRole`; the activity's public content is `{prompt, targetIds}` built from scratch. Target ids are not secret (they only fix the order of the placements array); accepted ids and explanation are never sent.
- **Alternatives**: client derives order from block order on the page (rejected: ambiguous across groups/rows and breaks when blocks are rearranged); server returns order on check (rejected: client needs it before checking).

## R5 — Exclusivity of items
- **Decision**: items are exclusive (Clarification Q1). Client uses `placeChip(…, reusable=false)`; server also treats a repeated item as wrong so the rule cannot be bypassed by a crafted request.
- **Consequence**: if two targets accept only the same single item, the activity can never be solved. The editor warns ("two targets need the same item") but does not block saving; it is a teacher-authoring concern.

## R6 — One drag context for scattered blocks
- **Decision**: a provider (inside `BlockRenderer`) holds one `DndContext`; draggables/droppables register from `LinkedItemButton`/`LinkedTargetBox` wherever they render (rows, groups). Drag ids are `item:{activityId}:{id}` / `target:{activityId}:{id}`; a drop onto another activity's target is ignored.
- **Rationale**: same sensors as 072 (mouse + touch, 6 px activation, `touch-none` on items). Builder cards do not use this provider; the card preview has its own small context so it does not collide with the builder's block-arrangement `DndContext`.
- **Alternatives**: custom pointer-event DnD (rejected: reinvents dnd-kit, accessibility cost).

## R7 — Errors
- **Decision**: overflow of items/targets → existing `409 ACTIVITY_FULL` with a type-specific message; all other bad content → 422 `VALIDATION_ERROR` (like 072/074). Wrong placements length → 422; unknown/non-playable → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`.

## R8 — Page limit and legacy
- **Decision**: no migration of data (spec out of scope); V52 only widens CHECKs. The 100-block limit is unchanged and counts every row.
