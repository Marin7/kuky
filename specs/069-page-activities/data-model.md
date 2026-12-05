# Data Model: Lesson Page Activities

## Schema change (`V46__lesson_page_activity_blocks.sql`)

```sql
-- type check: ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP','ACTIVITY')   (CHOICE_QUESTION removed)
-- no-nesting check: CHECK (type NOT IN ('GROUP','ACTIVITY') OR parent_block_id IS NULL)
-- plus a DO block converting existing CHOICE_QUESTION rows (see research Decision 10)
```

No table or column is added: an activity is a row of `lesson_page_blocks`; its answers are `BUTTON` rows whose `parent_block_id` is the activity (cascade delete already exists).

## Entity: Activity block

| Field | Where | Rules |
|-------|-------|-------|
| `id`, `lesson_page_id`, `display_order`, `row_index`, timestamps | columns | as for every top-level block |
| `type` | column | `'ACTIVITY'` |
| `parent_block_id` | column | always `NULL` (activities never nest) |
| `content.prompt` | JSONB | plain text, trimmed, control-free, **0–300** (optional) |
| `content.explanation` | JSONB | plain text, **0–300** (`""` = none) |
| `content.correctButtonId` | JSONB | UUID of one of its child buttons, or `null` |

## Entity: Answer

A `BUTTON` row with `parent_block_id = <activity id>`; content `{label (1–40), color, size}` as for any button; numbered `display_order` 0..k-1 within the activity, each its own row (`row_index = display_order`). **0–4** per activity.

## Derived state

An activity is **playable** when it has ≥ 2 answers and `correctButtonId` is one of them. Only playable activities are delivered to visitors and accept checks.

## Views of the content

| Consumer | Content |
|----------|---------|
| Admin responses | activity: `{prompt, explanation, correctButtonId}` + `children` (buttons) |
| Public lesson response | playable activity only: `{prompt}` + `children` (buttons) — **never `correctButtonId` or `explanation`** |
| Check response | `{correct: false}`, or `{correct: true, explanation}` (`explanation` omitted when empty) |

Visitor selections and results are not part of the model.

## Lifecycle

Create (own row, empty) → add answers (create buttons with `parentId`) → mark correct → arrange/reorder (layout endpoint) → delete (answers cascade). Deleting the correct answer or moving it out clears `correctButtonId`.
