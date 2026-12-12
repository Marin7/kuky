# Data Model: Sort Activity Block (spec 086)

## Migration `V64__sort_blocks.sql`

Widen the two checks on `lesson_page_blocks` (drop + re-add), no data change:

- `lesson_page_blocks_type_check`: current list (V59) + `'SORT'`.
- `lesson_page_blocks_group_no_nesting_check`: `type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT') OR parent_block_id IS NULL`.

`lesson_page_published_blocks` has no type check — unchanged. No new column (no `image_id`, `audio_id`).

## Block `SORT` — `content` JSONB (draft and published)

| Field | Type | Rules |
|-------|------|-------|
| `prompt` | string | trimmed, control characters removed, 0–300 |
| `explanation` | string | same cleaning, 0–300; must be text if present |
| `itemIds` | UUID[] | 0–10 distinct (over 10 → `409 ACTIVITY_FULL`); **list order = correct order**; each a BUTTON/TEXT/IMAGE block of the same page (top level or group child), not linked to any other activity (service check, 422) |

Pure `SortContent` (`lessons/service`, unit-tested in `SortContentTest`):

- `normalize(content)` → exactly `{prompt, explanation, itemIds}`.
- `without(stored, removedIds)` — drops deleted blocks (block or group delete).
- `existingItems(stored, pageBlocks)` — ids still present with an allowed type, list order.
- `slotOrder(stored, pageBlocks)` — existing item ids in **page reading order** (top-level `display_order`; group children at their group's place).
- `itemKey(block)` — `BUTTON:<label>` / `TEXT:<plain text, whitespace collapsed>` / `IMAGE:<imageId>|<alt>`.
- `isPlayable(stored, pageBlocks)` — ≥ 2 existing items and ≥ 2 distinct keys.
- `shuffle(stored, pageBlocks, random)` — permutation of existing items for the slots, never key-equal to the correct arrangement (rotate by one if it is).
- `check(stored, pageBlocks, order)` → `boolean[]` per slot: `key(order[k]) == key(existing[k])`; `order` must be a permutation of the existing items (else `IllegalArgumentException` → 422).
- `revealOrder(stored, pageBlocks)` → existing items in correct order.
- `publicView(slotIds)` → `{prompt, slotIds}`.

Limits mirrored in `front-end/src/lib/pageBlocks.ts` as `SORT_PROMPT_MAX_LENGTH`, `SORT_EXPLANATION_MAX_LENGTH`, `SORT_MIN_ITEMS` (2), `SORT_MAX_ITEMS` (10), `SORT_WRONG_TRIES_TO_REVEAL` (3), `SORT_ITEM_TYPES` — keep identical.

## Links (`BlockLinks`)

New role `SORT`: `linkMap` adds `existingItems → (activityId, SORT)`. `PageBlockService.linkedIdsOf` includes a SORT's `itemIds` so a block can belong to one activity of any kind. Admin responses carry `activityId` + `activityRole: "SORT"` on linked BUTTON/TEXT/IMAGE blocks; the builder badge derives the position N from the activity's `itemIds`.

## Public shape (`PublicPageAssembler`)

For a playable SORT (published blocks; draft in the teacher preview):

- `shown = shuffle(...)`; for slot k (the place of `slotOrder[k]`), the response is built from block `shown[k]` (id, type, content) with slot k's `row` and parent group, and tagged `activityId` + `activityRole: "SORT"`.
- The SORT block's content is `{prompt, slotIds: shown}` (admin preview: full admin content merged with `slotIds`).
- Non-playable SORT: left out; its blocks render as ordinary blocks in place, untagged.

`PageBlock.publicContent()` returns only `{prompt}` for SORT (never `itemIds`/`explanation`).

## Learner state (client only, never stored)

Per activity in `SortProvider`: `arrangement` (block id per slot), `selected` (slot index | null), `results` (bool per slot | null), `status` (`idle | checking | wrong | right | revealed | gone`), `wrongTries`, `explanation`. Locked when `right`/`revealed`. Reset on reload (subtree keyed by page id).
