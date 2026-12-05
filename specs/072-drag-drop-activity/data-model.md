# Data Model: Drag-and-Drop Activity

No new table or column. Migration `V49__lesson_page_drag_drop_blocks.sql` only widens the constraints on `lesson_page_blocks`:

- `lesson_page_blocks_type_check`: allow `'DRAG_DROP'` (plus all existing types, incl. `TRUE_FALSE`).
- `lesson_page_blocks_group_no_nesting_check`: `DRAG_DROP` must have `parent_block_id IS NULL` (like `GROUP`, `ACTIVITY`, `FILL_ANSWER`, `TRUE_FALSE`).
- Existing `CHECK ((type='IMAGE') = (image_id IS NOT NULL))` already forbids `image_id` here.

## `DRAG_DROP` block (row of `lesson_page_blocks`)

| Field | Rule |
|-------|------|
| `type` | `DRAG_DROP` |
| `parent_block_id` | always null (top level) |
| `display_order`, `row_index` | as every top-level block (rows of 1–3) |
| `content.prompt` | text with `___` blanks; trimmed, 1–500 chars, no control characters; blank = exactly three underscores not adjacent to another (`BlankPassageParser`) |
| `content.bank[]` | 1–30 chips `{id, label}`; `id` unique, 1–64 chars `[A-Za-z0-9_-]`; `label` plain text, trimmed, 1–40 chars (duplicate labels allowed — chips are distinct by id) |
| `content.blanks[]` | one `{correctBankIds}` per blank in the prompt, in order; 1–10 ids each, each id ∈ `bank`, no duplicates within a blank |
| `content.explanation` | plain text, trimmed, 0–300 (`""` when none) |

Blank count: 1–10 (spec FR-002); `blanks.length` must equal the prompt's blank count.

**Draft** (create only): the default block is `{prompt:"Completa la frase: ___", bank:[], blanks:[{correctBankIds:[]}], explanation:""}`. Every teacher update must be complete: 1–10 blanks, ≥ 1 chip, every blank with ≥ 1 accepted chip (else 422).

**Playable**: ≥ 1 blank, `blanks.length` = blank count, every blank has ≥ 1 accepted id present in `bank`. Non-playable blocks exist for the teacher but are omitted from the public lesson response and return 404 on check.

**Reusable bank** (derived, not stored): some chip id is accepted by two or more blanks (`DragDropStructureSupport.isBankReusable`). Chips stay available after placing when reusable; otherwise a placed chip is unavailable until removed.

**Check**: `placements` = array of chip id|null, length = blank count. Right ⇔ every `placements[i]` non-null and ∈ `blanks[i].correctBankIds`. Matching is by chip id, never by label.

**Lifecycle**: created as a draft → edited (last-write-wins) → deleted. Deleting the page/lesson cascades. Counts toward the 100-block page limit.

## Views

| View | Content |
|------|---------|
| Public (`publicContent()`) | `{prompt, bank:[{id,label}], bankReusable}` — built from a whitelist; never `blanks`, never `explanation` |
| Admin (`viewContent()`) | full content (as stored) |
| Check response | `{correct, explanation?}` — explanation only when correct and non-empty |
