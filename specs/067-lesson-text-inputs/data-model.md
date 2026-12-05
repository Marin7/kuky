# Data Model: Lesson Page Text Inputs

## Schema change (`V43__lesson_page_text_input_blocks.sql`)

```sql
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT'));
```

Nothing else: no table, column or index. `image_id` stays NULL (V40 check); `lesson_page_id ... ON DELETE CASCADE` removes inputs with their page/lesson; `display_order`/`row_index` (V42) work unchanged.

## Entity: Text input block

A row of `lesson_page_blocks` with `type = 'TEXT_INPUT'`.

| Field | Where | Rules |
|-------|-------|-------|
| `id`, `lesson_page_id`, `display_order`, `row_index`, timestamps | columns | as for every block |
| `type` | column | `'TEXT_INPUT'` |
| `image_id` | column | always `NULL` |
| `content.label` | JSONB | plain text; control chars removed, trimmed; **0–100** characters; optional (`""` = no label); new block default `""` |

Stored `content` contains exactly `{label}` (other keys dropped on write). Example: `{"label":"Tu respuesta"}`.

Visitor-typed text is **not** part of the model: client state only, max 2,000 characters.

## Lifecycle

Create (appended as its own row; shared 30-block limit) → edit label (last write wins) → arrange/move (existing layout endpoint) → delete (rows compact). Page/lesson deletion cascades.
