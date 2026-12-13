# Data Model: Find the Errors Activity Block (spec 089)

## Migration `V66__find_errors_blocks.sql`

Widen the two checks on `lesson_page_blocks` (drop + re-add), no data change:

- `lesson_page_blocks_type_check`: current list (V65) + `'FIND_ERRORS'`.
- `lesson_page_blocks_group_no_nesting_check`: `type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','DRAG_DROP_LINKED','MULTI_BLANK','MATCHING','SORT','CLASSIFY','FIND_ERRORS') OR parent_block_id IS NULL`.

`lesson_page_published_blocks` has no type check — unchanged. No new column.

## Block `FIND_ERRORS` — `content` JSONB (draft and published)

| Field | Type | Rules |
|-------|------|-------|
| `prompt` | string | trimmed, control characters removed, 0–300 |
| `explanation` | string | same cleaning, 0–300; must be text if present |
| `items` | array | 0–20 entries (over 20 → `409 ACTIVITY_FULL`), teacher order |
| `items[].id` | UUID | distinct; a BUTTON/TEXT/IMAGE block of the same page (top level or group child), not linked to any other activity (service check, 422) |
| `items[].wrong` | boolean | missing → `false`; any non-boolean value → 422 |
| `items[].correction` | string | trimmed, whitespace collapsed, control characters removed, 0–100; must be `""` when `wrong` is false (else 422) |

Pure `FindErrorsContent` (`lessons/service`, unit-tested in `FindErrorsContentTest`):

- `normalize(content)` → exactly `{prompt, explanation, items:[{id, wrong, correction}]}`.
- `without(stored, removedIds)` — drops deleted blocks (block or group delete) with their mark and correction.
- `itemIds(stored)` — all linked ids (for `linkedIdsOf` / `requireItemLinks`).
- `existingItems(stored, pageBlocks)` — linked ids still present with an allowed type, in **page reading order** (`SortContent.readingOrder`).
- `errorIds(stored, pageBlocks)` — existing items marked wrong, reading order.
- `isPlayable(stored, pageBlocks)` — ≥ 2 existing items, ≥ 1 wrong, ≥ 1 correct.
- `check(stored, pageBlocks, selected)` → `boolean[]` per selected id (`true` ⇔ it is a wrong item). `IllegalArgumentException` (→ 422) when `selected` is null, its size ≠ error count, it has duplicates, or an id is not an existing item.
- `corrections(stored, pageBlocks)` → ordered map existing wrong id → correction, non-empty only.
- `explanation(stored)`.
- `publicView(stored, pageBlocks)` → `{prompt, errorCount, itemIds}`.

Limits mirrored in `front-end/src/lib/pageBlocks.ts` as `FIND_ERRORS_PROMPT_MAX_LENGTH` (300), `FIND_ERRORS_EXPLANATION_MAX_LENGTH` (300), `FIND_ERRORS_CORRECTION_MAX_LENGTH` (100), `FIND_ERRORS_MIN_ITEMS` (2), `FIND_ERRORS_MAX_ITEMS` (20), `FIND_ERRORS_WRONG_TRIES_TO_REVEAL` (3), `FIND_ERRORS_ITEM_TYPES` — keep identical.

## Links (`BlockLinks`)

New role `FIND_ITEM`: `linkMap` adds `existingItems → (activityId, FIND_ITEM)`. `PageBlockService.linkedIdsOf` includes a FIND_ERRORS's item ids so a block belongs to one activity of any kind. Admin responses carry `activityId` + `activityRole: "FIND_ITEM"` on linked BUTTON/TEXT/IMAGE blocks; the builder badge reads the item's `wrong` flag from the activity's content.

Cleanup (`PageBlockService.unlink`): deleting an item, or a group holding items, rewrites the activity with `without`. Deleting the activity never deletes the blocks. Moving/rearranging never touches links.

## Public shape (`PublicPageAssembler`)

For a playable FIND_ERRORS (published blocks; draft in the teacher preview):

- each existing item is tagged `activityId` + `activityRole: "FIND_ITEM"` where it stands (top level or group child);
- the activity's content is `{prompt, errorCount, itemIds}` (teacher preview: admin content merged with those fields);
- non-playable: left out; its blocks render as ordinary blocks, untagged.

`PageBlock.publicContent()` returns only `{prompt}` for FIND_ERRORS (never `items`/`explanation`).

## Learner state (client only, never stored)

Per activity in `FindErrorsProvider`: `marked` (ids, insertion order, ≤ `errorCount`), `results` (id → bool | none), `corrections` (id → text, after right/reveal), `status` (`idle | checking | wrong | right | revealed | gone`), `wrongTries`, `explanation`, `capHint` (bool). Locked when `right`/`revealed`. Reset on reload (subtree keyed by page id).
