# Data Model: Arrange Page Elements

## Schema change (`V42__lesson_page_block_rows.sql`)

```sql
ALTER TABLE lesson_page_blocks ADD COLUMN row_index INT;
UPDATE lesson_page_blocks SET row_index = display_order;      -- every existing block is its own row
ALTER TABLE lesson_page_blocks ALTER COLUMN row_index SET NOT NULL;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_row_index_check CHECK (row_index >= 0);
```

No new table, no new index (≤ 30 blocks per page; reads are by page).

## Invariants (per lesson page, maintained by `PageBlockService` under the page-row lock)

| Rule | Detail |
|------|--------|
| Reading order | `display_order` is contiguous `0..n-1` and is the row-major reading order |
| Rows | `row_index` is contiguous `0..r-1` and non-decreasing along `display_order` |
| Row size | at most **3** blocks share a `row_index` (`PageLayout.MAX_PER_ROW`) |
| Block limit | unchanged: ≤ 30 blocks per page |
| Within a row | left-to-right order = `display_order` |

## Entities

- **Page element (block)** — existing `lesson_page_blocks` row (TEXT/IMAGE/BUTTON); gains `row_index`. Content, type, image reference untouched by arranging.
- **Row** — not stored as an entity: the set of blocks of one page with the same `row_index`.
- **Page arrangement** — the page's blocks ordered by `(row_index, display_order)`; replaced as a whole by each layout save.

## Lifecycle / transitions

| Event | Effect |
|-------|--------|
| Block created | appended as its own row at the end: `row_index = max+1` (or 0), `display_order = count` |
| Layout saved | all blocks get new `display_order` / `row_index` from the submitted rows (validated; atomic) |
| Block deleted | remaining blocks compacted: `display_order` 0..n-1, rows renumbered 0..r-1 keeping grouping; a row left empty disappears, a row left with one block is a normal single-block row |
| Image file replaced / block content edited | no layout change |
| Page or lesson deleted | blocks cascade-deleted as before |
| Migration | every pre-existing block → own row; pages render as before |

## Layout validation (`PageLayout.validate`)

Input: `rows: List<List<UUID>>`, `existingIds: Set<UUID>`. Reject (→ 422 `VALIDATION_ERROR`) when: `rows` empty while blocks exist; any row empty; any row has > 3 ids; an id repeated; the id multiset ≠ `existingIds` (missing or unknown id). Accept `[]` only when the page has no blocks.

## Front-end types (`lib/pageBlocks.ts`, `lib/pageLayout.ts`)

```ts
interface BlockBase { id: string; row: number /* 1-based; equal = same row */ }
type Rows<T> = T[][];                       // groupIntoRows(blocks) — array order = reading order
export const MAX_PER_ROW = 3;               // mirrors PageLayout.MAX_PER_ROW — keep identical
```
