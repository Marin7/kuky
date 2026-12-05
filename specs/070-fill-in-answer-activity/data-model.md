# Data Model: Fill-in-the-Answer Activity

No new table or column. Migration `V47__lesson_page_fill_answer_blocks.sql` only widens the constraints on `lesson_page_blocks`:

- `lesson_page_blocks_type_check`: allow `'FILL_ANSWER'` (plus all existing types).
- `lesson_page_blocks_group_no_nesting_check`: `FILL_ANSWER` must have `parent_block_id IS NULL` (like `GROUP` and `ACTIVITY`).
- Existing `CHECK ((type='IMAGE') = (image_id IS NOT NULL))` already forbids `image_id` here.

## `FILL_ANSWER` block (row of `lesson_page_blocks`)

| Field | Rule |
|-------|------|
| `type` | `FILL_ANSWER` |
| `parent_block_id` | always null (top level, never in a group/activity) |
| `display_order`, `row_index` | as every top-level block (rows of 1–3) |
| `content.prompt` | plain text, trimmed, 1–300 characters, no control characters |
| `content.answers` | array of 1–5 strings, each trimmed, 1–100 characters; duplicates (after the match normalisation) dropped keeping the first; order preserved |
| `content.explanation` | plain text, trimmed, 0–300 (`""` when none) |

**Matching normalisation** (`FillAnswerContent.matchKey`): trim → collapse whitespace runs to one space → Unicode NFC → `toLowerCase(Locale.ROOT)`.

**Playable**: `answers.length ≥ 1`. Non-playable blocks exist for the teacher but are omitted from the public lesson response and return 404 on check/reveal.

**Lifecycle**: created empty-ish (default prompt "Completa: ___", no answers) → edited (last-write-wins) → deleted. Deleting the page/lesson cascades. Counts toward the 100-block page limit.

**Public view** (`publicContent()`): `{prompt}` only. **Admin view** (`viewContent()`): full content.
