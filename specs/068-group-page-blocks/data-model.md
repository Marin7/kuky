# Data Model: Group Blocks

## `lesson_page_blocks` (changed by V44)

| Column | Change | Notes |
|--------|--------|-------|
| `type` | check widened to `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP` | |
| `parent_block_id` | **new**, `UUID NULL`, FK → `lesson_page_blocks(id)` `ON DELETE CASCADE` | `NULL` = top-level block; set = child of that group |
| `content` | `GROUP` stores `{}` | no fields today (seam for a later title/style) |

Constraints / invariants:

- `CHECK (type <> 'GROUP' OR parent_block_id IS NULL)` — groups never nest.
- App-enforced under the page-row lock (`LessonPageRepository.lockPage`): the parent is a `GROUP` of the **same page**; ≤ 10 children per group, rows of 1–2 (`row_index` is the row inside the group); page total ≤ 100 (all rows); children of a group have contiguous `display_order` 0..k-1; top-level `display_order` 0..n-1 and `row_index` contiguous (rows of 1–3) among top-level only; children have their own contiguous `row_index` per group.
- `image_id` rules (V40) unchanged and apply to children.
- Index: `lesson_page_blocks_parent_idx (parent_block_id, display_order)`.
- Existing rows: `parent_block_id` stays `NULL` → every existing page unchanged (FR-015).

## Entities (from the spec)

- **Group block** = row with `type='GROUP'`, `parent_block_id IS NULL`; 0–10 child rows.
- **Grouped element** = row with `parent_block_id` set; type ∈ TEXT/IMAGE/BUTTON/TEXT_INPUT.
- **Lesson page** owns all rows through `lesson_page_id` (children also carry the page id, so page cascade and page-wide count/locking need no join).

## State transitions

- add child: group not full → append `display_order = k`.
- layout apply: rows and per-group lists replace positions atomically; a block may switch between top-level and any group.
- ungroup: children → top-level rows (own row each) inserted at the group's top-level position; group row deleted; compaction.
- delete group: cascade children; top-level compaction. Delete child: group compaction.
