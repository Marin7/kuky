# Research: Classify Activity Block (spec 087)

No `NEEDS CLARIFICATION` remained in the Technical Context; the decisions below settle the open design points of the spec against the existing linked-activity code (specs 074–077, 086) and groups (spec 068).

## R1 — Storage: links and assignments in JSONB, no new table or column

- **Decision**: new block type `CLASSIFY`; `content` = `{prompt, explanation, categoryIds, items:[{id, categoryId}]}`. `categoryIds` are GROUP ids in the teacher's order; `items` are BUTTON/TEXT/IMAGE ids with the GROUP they belong to (`null` while authoring). Flyway `V65__classify_blocks.sql` only widens `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`; `lesson_page_published_blocks` has no type check (V58).
- **Rationale**: identical to MATCHING/SORT; publish/discard (`copyDraftToPublished` copies `content` and keeps block ids), the block limit, deletion cleanup and the teacher endpoints work unchanged.
- **Alternatives**: a `categoryId` per item stored on the item block (rejected — links never live on the linked block); a link table (rejected — no other activity has one).

## R2 — A GROUP as a linked block (role `CATEGORY`)

- **Decision**: `BlockLinks.Role` gains `CATEGORY` (for groups) and `CLASSIFY_ITEM` (for items). `requireLinks` for CLASSIFY checks each category id is a `GROUP` of the same page and each item id a BUTTON/TEXT/IMAGE of the same page (`requireItemLinks`), no id twice, no id used by another activity (`linkedIdsOf` includes a CLASSIFY's categories and items) (422). A `categoryId` outside `categoryIds` is normalized to `null` rather than refused, so unlinking a category leaves its items linked but unassigned (FR-004). `adminOf` also loads links for `GROUP` blocks so a linked group's admin response carries `activityId` + `activityRole: "CATEGORY"` (`topLevelAdmin` already uses the full link map).
- **Rationale**: keeps "a block belongs to at most one activity of any kind" uniform; groups are always top level (`CHECK` + `PageLayout`), so the only new link target type is GROUP.
- **Alternatives**: allow a group to be a category of several activities (rejected — ambiguous drop targets on one page).

## R3 — Hiding the answer (no shuffle needed)

- **Decision**: public content of a playable CLASSIFY is `{prompt, categoryIds, itemIds}` — `categoryIds` = existing categories in teacher order (visible anyway), `itemIds` = existing items in **page reading order** (top-level `display_order`, a group's children at the group's place — same traversal as `SortContent.slotOrder`), never the teacher's `items` list or any `categoryId`. Groups are tagged `activityRole: "CATEGORY"`, items `"CLASSIFY_ITEM"`, both with `activityId`.
- **Rationale**: unlike SORT, the layout does not encode the answer — every item starts unplaced in its own place and an item inside one of its own categories makes the activity non-playable (R5). Ordering by reading order (not by the teacher's list) keeps the list order from hinting at categories (FR-008).
- **Alternatives**: server-side shuffle as in spec 086 (rejected — nothing to hide; it would only move blocks around for no reason).

## R4 — Check / reveal contract

- **Decision**: extend the public `POST /api/v1/lesson-page-blocks/{id}/check` with `{assignments:[groupId,…]}` — one category id per item, in the public `itemIds` order. Wrong length, a null, or an id that is not one of the activity's existing categories → 422. Returns `{correct, results:[bool per item], explanation?}` (`CheckAnswerResponse.results` exists, `NON_NULL`). `POST …/reveal` returns `RevealAnswerResponse.assignments` (correct category per item, same order) + `explanation?`. Both 404 for an unknown, unpublished or non-playable activity (published blocks only, spec 079).
- **Rationale**: the same dispatch-by-type the other activities use; per-item results drive the per-item marks (FR-009).
- **Interchangeable items**: since playability forbids identical items in different categories, comparing each item's own category is already key-equivalent — no key comparison at check time.

## R5 — Playability

- **Decision**: pure `ClassifyContent.isPlayable(content, pageBlocks)` ⇔ ≥ 2 existing categories (GROUPs on the page), ≥ 2 existing items, every existing item assigned to an existing category, every existing category holding ≥ 1 existing item, no existing item whose `parentBlockId` is one of the activity's categories, and no two existing items with the same `SortContent.itemKey` in different categories. `ClassifyContent.problems(...)` returns the failing rules as codes for the builder card (mirrored in `lib/classifyActivity.ts`).
- **Rationale**: spec FR-005; reusing `SortContent.itemKey` keeps "identical" consistent with sort (button label / plain text / picture + alt).
- **Note**: an item moved into a category group via the layout endpoint is *not* refused (the layout stays independent of activities, as for every other activity); the activity just becomes non-playable and the card says why.

## R6 — Cleanup when groups go away

- **Decision**: `ClassifyContent.without(content, removed)` drops removed category ids (their items keep the link with `categoryId: null`) and removed items. `PageBlockService.delete` on a GROUP unlinks `{group id} ∪ children`; `ungroup` unlinks `{group id}` before deleting the group. Deleting the CLASSIFY never touches the linked blocks.
- **Rationale**: FR-004; today group delete only unlinks children because no activity linked a group.

## R7 — Rendering empty category groups and placed items

- **Decision**: `BlockView` currently returns `null` for a GROUP with no children; a GROUP with `activityRole: "CATEGORY"` inside a `ClassifyProvider` renders `ClassifyCategoryFrame` instead: the normal `GroupBlockFrame` with its children (rows as today) followed by a wrapping row (`flex flex-wrap`, one per line below `sm`) of the items placed there, drawn compactly with the existing `SortItemContent` (button keeps label/colour, text its formatting with inert links, picture capped like images in groups), the whole frame a `useDroppable` target with a visible "Suelta aquí" hint while empty. An item with role `CLASSIFY_ITEM` renders `ClassifyItem`: draggable + selectable in its place while unplaced, a faded dashed outline of the same size (droppable, to send it back) while placed. Without a provider (builder) both render as today.
- **Rationale**: FR-006/FR-007 and the clarified "items dropped into a group sit inside its frame"; placement is client state only, so the stored layout and the 10-child limit are untouched (FR-012).
- **Alternatives**: physically moving the block element into the group (rejected — the page would reflow and the original place would vanish; the outline keeps the page stable).

## R8 — Interaction and drag layer

- **Decision**: page-level `ClassifyProvider` (`components/lessons/ClassifyContext.tsx`) nested inside `LinkedDragDropProvider` like `SortProvider`, sharing its `DndContext` through `useDndMonitor` (`standalone` mode brings its own for the builder preview). Per activity: `placement: Record<itemId, categoryId|null>`, `selected`, `results`, `status` (`idle|checking|wrong|right|revealed|gone`), `wrongTries`, `explanation`. Click/Enter/Space on an item selects it; activating a category then places it; activating the same item cancels; activating a placed item returns it; Escape clears. Drop on a category places, drop on the item's own outline unplaces, drop elsewhere does nothing. `DragOverlay` portalled to `<body>` and scaled on slides (existing pattern). Screen-reader announcements via an `aria-live` region: "‹item› → ‹category› (n elementos)".
- **Rationale**: same models as sort/matching; no dnd-kit `KeyboardSensor` (no other activity uses one).

## R9 — Category names

- **Decision**: a category's display name = plain text of the group's first child that is a TEXT (`RichTextDocument` plain text) or BUTTON (label), trimmed, else "Categoría N" (N = 1-based position in `categoryIds`). Pure helper in `lib/classifyActivity.ts`; the server never needs it.
- **Rationale**: spec edge case; groups have no title of their own (`GROUP.content` is `{}`).

## R10 — Page completion and page-level Comprobar

- **Decision**: add `CLASSIFY` to `ACTIVITY_BLOCK_TYPES` (`lib/pageProgress.ts`); `ClassifyBlockView` reports done via `useReportActivityDone` (right or revealed) and joins `useMergedCheck` with `ready` = every item placed; its own Comprobar is hidden under a `PageCheckProvider`, as for matching/sort.

## R11 — Builder

- **Decision**: **Añadir actividad de clasificar** (top level, not theory) → `ClassifyEditor`: instruction; a `LinkedBlocksPicker` of GROUPs for categories (max 6, up/down = category order; group labels via R9); a `LinkedBlocksPicker` of BUTTON/TEXT/IMAGE for items (max 10); per linked item a Shadcn `Select` of its category; explanation. `ClassifyBlockCard` lists each category with its items and the `problems` messages (incl. "item inside a category", "identical items in different categories"). `ClassifyPreview` (own `ClassifyProvider standalone`, local check) shows the categories as small labelled frames and the items as a compact row. Badges: **Categoría N de una actividad de clasificar** on linked groups (`GroupBlockCard`), **Elemento de una actividad de clasificar** on items. `Arrangement.noGroup`, `PageLayout` and `TheoryBlocks` exclude CLASSIFY.
