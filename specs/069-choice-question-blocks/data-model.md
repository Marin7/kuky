# Data Model: Lesson Page Choice Questions

## Schema change (`V45__lesson_page_choice_question_blocks.sql`)

```sql
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'CHOICE_QUESTION'));
```

Nothing else: no table, column or index. `image_id` stays NULL (V40 check); `lesson_page_id` and `parent_block_id` cascade deletes; `display_order`/`row_index` work unchanged.

## Entity: Choice question block

A row of `lesson_page_blocks` with `type = 'CHOICE_QUESTION'`.

| Field | Where | Rules |
|-------|-------|-------|
| `id`, `lesson_page_id`, `parent_block_id`, `display_order`, `row_index`, timestamps | columns | as for every block |
| `type` | column | `'CHOICE_QUESTION'` |
| `image_id` | column | always `NULL` |
| `content.prompt` | JSONB | plain text, trimmed, control-free, **1–300** |
| `content.options` | JSONB | array of **2–4** plain-text strings, each trimmed, control-free, **1–100**, distinct ignoring case |
| `content.correctIndex` | JSONB | integer, `0 ≤ i < options.length` |

Example stored content: `{"prompt":"¿Cómo se dice dog?","options":["perro","gato","pájaro"],"correctIndex":0}`

## Views of the content

| Consumer | Content |
|----------|---------|
| Admin responses (`viewContent()`) | full: `prompt`, `options`, `correctIndex` |
| Public lesson response (`publicContent()`) | `{prompt, options}` only — **never `correctIndex`** |
| Check response | `{correct: boolean}` only |

Visitor selections and results are not part of the model.

## Lifecycle

Create (appended as its own row, or last in a group; shared block limit) → edit (last write wins) → arrange/move → delete. Page, group and lesson deletion cascades.
