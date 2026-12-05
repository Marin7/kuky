# Data Model: True/False Activity

No new table or column. Migration `V48__lesson_page_true_false_blocks.sql` only widens the constraints on `lesson_page_blocks`:

- `lesson_page_blocks_type_check`: allow `'TRUE_FALSE'` (plus all existing types).
- `lesson_page_blocks_group_no_nesting_check`: `TRUE_FALSE` must have `parent_block_id IS NULL` (like `GROUP`, `ACTIVITY`, `FILL_ANSWER`).
- Existing `CHECK ((type='IMAGE') = (image_id IS NOT NULL))` already forbids `image_id` here.

## `TRUE_FALSE` block (row of `lesson_page_blocks`)

| Field | Rule |
|-------|------|
| `type` | `TRUE_FALSE` |
| `parent_block_id` | always null (top level, never in a group/activity) |
| `display_order`, `row_index` | as every top-level block (rows of 1–3) |
| `content.prompt` | the statement: plain text, trimmed, 1–300 characters, no control characters |
| `content.correct` | boolean `true`/`false`, or `null` only while a draft (allowed on create; every teacher update must set it) |
| `content.explanation` | plain text, trimmed, 0–300 (`""` when none) |

**Playable**: `correct` is a boolean. Non-playable blocks exist for the teacher but are omitted from the public lesson response and return 404 on check.

**Check**: right ⇔ the visitor's `choice` equals `content.correct`.

**Lifecycle**: created as a draft (default statement, `correct: null`) → edited (last-write-wins) → deleted. Deleting the page/lesson cascades. Counts toward the 100-block page limit.

**Public view** (`publicContent()`): `{prompt}` only. **Admin view** (`viewContent()`): full content.
