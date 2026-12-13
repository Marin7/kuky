# Data Model: Classify Activity Block (spec 087)

## Migration `V65__classify_blocks.sql`

Widen the two checks on `lesson_page_blocks` (drop + re-add), no data change:

- `lesson_page_blocks_type_check`: current list (V64) + `'CLASSIFY'`.
- `lesson_page_blocks_group_no_nesting_check`: `type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT','CLASSIFY') OR parent_block_id IS NULL`.

`lesson_page_published_blocks` has no type check — unchanged. No new column.

## Block `CLASSIFY` — `content` JSONB (draft and published)

| Field | Type | Rules |
|-------|------|-------|
| `prompt` | string | trimmed, control characters removed, 0–300 |
| `explanation` | string | same cleaning, 0–300 |
| `categoryIds` | UUID[] | 0–6 distinct (over 6 → `409 ACTIVITY_FULL`); order = display order of categories; each a **GROUP** of the same page not linked to any other activity (service check, 422) |
| `items` | `{id: UUID, categoryId: UUID \| null}[]` | 0–10 (over 10 → `409 ACTIVITY_FULL`); `id` distinct, never also in `categoryIds`; each a BUTTON/TEXT/IMAGE of the same page (top level or group child) not linked to any other activity (422); `categoryId` null or ∈ `categoryIds` — a `categoryId` naming a group that is not in `categoryIds` (e.g. a category just unlinked) is stored as `null`, never refused |

A freshly created activity is `{prompt:"", explanation:"", categoryIds:[], items:[]}`; incomplete content is valid — playability is separate.

Pure `ClassifyContent` (`lessons/service`, unit-tested in `ClassifyContentTest`):

- `normalize(content)` → exactly the four fields above (structure, limits, distinctness); item `categoryId`s that are not in `categoryIds` become `null` (FR-004: unlinking a category leaves its items linked but unassigned).
- `categoryIds(content)`, `itemIds(content)`, `categoryOf(content, itemId)`.
- `without(stored, removedIds)` — drops removed categories (items keep their link, `categoryId` → null) and removed items.
- `existingCategories(stored, pageBlocks)` — category ids still present as GROUPs, teacher order.
- `existingItems(stored, pageBlocks)` — item ids still present with an allowed type.
- `itemOrder(stored, pageBlocks)` — existing items in **page reading order** (top-level `display_order`; group children at their group's place).
- `problems(stored, pageBlocks)` → set of `FEW_CATEGORIES`, `FEW_ITEMS`, `UNASSIGNED_ITEM`, `EMPTY_CATEGORY`, `ITEM_IN_CATEGORY`, `IDENTICAL_ACROSS_CATEGORIES`; `isPlayable` ⇔ empty. Identity uses `SortContent.itemKey`.
- `check(stored, pageBlocks, assignments)` → `boolean[]` per item in `itemOrder`; `assignments` must have one entry per existing item, each one of `existingCategories` (else `IllegalArgumentException` → 422).
- `revealAssignments(stored, pageBlocks)` → correct category id per item in `itemOrder`.
- `publicView(stored, pageBlocks)` → `{prompt, categoryIds: existingCategories, itemIds: itemOrder}`.
- `explanation(stored)`.

Limits mirrored in `front-end/src/lib/pageBlocks.ts` as `CLASSIFY_PROMPT_MAX_LENGTH` (300), `CLASSIFY_EXPLANATION_MAX_LENGTH` (300), `CLASSIFY_MIN_CATEGORIES` (2), `CLASSIFY_MAX_CATEGORIES` (6), `CLASSIFY_MIN_ITEMS` (2), `CLASSIFY_MAX_ITEMS` (10), `CLASSIFY_WRONG_TRIES_TO_REVEAL` (3), `CLASSIFY_ITEM_TYPES` — keep identical. `problems` is mirrored in `lib/classifyActivity.ts`.

## Links (`BlockLinks`)

New roles `CATEGORY` and `CLASSIFY_ITEM`: `linkMap` adds `existingCategories → (activityId, CATEGORY)` and `existingItems → (activityId, CLASSIFY_ITEM)`. `PageBlockService.linkedIdsOf` includes a CLASSIFY's `categoryIds` and item ids, so a block or group belongs to one activity of any kind. Admin responses carry `activityId` + `activityRole` on linked GROUP (`CATEGORY`) and BUTTON/TEXT/IMAGE (`CLASSIFY_ITEM`) blocks; the builder derives "Categoría N" and the item's category from the activity's content.

## Lifecycle of links

| Event | Effect on CLASSIFY content |
|-------|----------------------------|
| Item block deleted | removed from `items` |
| Category GROUP deleted | removed from `categoryIds`; its children that were items removed from `items`; items assigned to it → `categoryId: null` |
| Category unlinked by the teacher (removed from `categoryIds`) | items assigned to it → `categoryId: null` |
| Category GROUP ungrouped | removed from `categoryIds`; items assigned to it → `categoryId: null` (children survive as top-level blocks) |
| Blocks moved / rearranged (incl. into a category group) | none (an item inside its own category makes the activity non-playable) |
| CLASSIFY deleted | linked groups and blocks untouched |
| Publish / discard | content copied with the rest of the page (same block ids) |

## Public shape (`PublicPageAssembler`)

For a playable CLASSIFY (published blocks; draft in the teacher preview):

- The CLASSIFY block's content is `publicView` (admin preview: full admin content merged with `categoryIds`/`itemIds` derived lists, used for local checks).
- Each existing category GROUP carries `activityId` + `activityRole: "CATEGORY"` (and its children as usual, possibly none).
- Each existing item carries `activityId` + `activityRole: "CLASSIFY_ITEM"`.
- Non-playable CLASSIFY: left out; its groups and blocks are untagged and render as today (an empty group stays invisible).

`PageBlock.publicContent()` returns only `{prompt}` for CLASSIFY (never `items`/`explanation`).

## Learner state (client only, never stored)

Per activity in `ClassifyProvider`: `placement` (item id → category id | null), `selected` (item id | null), `results` (item id → bool | null), `status` (`idle | checking | wrong | right | revealed | gone`), `wrongTries`, `explanation`. Locked when `right`/`revealed`. Reset on reload (page subtree keyed by page id).
