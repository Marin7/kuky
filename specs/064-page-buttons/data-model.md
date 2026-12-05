# Data Model: Lesson Page Buttons

## Schema change (`V41__lesson_page_button_blocks.sql`)

```sql
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON'));
```

Nothing else: no new table, no new column, no new index. The V40 constraint `(type = 'IMAGE') = (image_id IS NOT NULL)` already guarantees `image_id IS NULL` for `BUTTON` rows. `lesson_page_id ... ON DELETE CASCADE` already removes buttons with their page/lesson.

## Entity: Button block

A row of `lesson_page_blocks` with `type = 'BUTTON'`.

| Field | Where | Rules |
|-------|-------|-------|
| `id`, `lesson_page_id`, `display_order`, `created_at`, `updated_at` | columns | as for every block; `display_order` contiguous 0..n-1 per page |
| `type` | column | `'BUTTON'` |
| `image_id` | column | always `NULL` |
| `content.label` | JSONB | plain text; control chars removed, whitespace trimmed; **1–40** characters; required |
| `content.color` | JSONB | one of `primary`, `blue`, `green`, `amber`, `red`, `slate`; default for new buttons `primary` |
| `content.size` | JSONB | one of `SMALL`, `MEDIUM`, `LARGE`; default for new buttons `MEDIUM` |

Stored `content` contains exactly those three keys (other keys dropped on write).

Example: `{"label":"Empezar","color":"green","size":"LARGE"}`

## Relationships and lifecycle

- Belongs to exactly one lesson page; counts toward the shared 30-block limit (`409 LESSON_PAGE_BLOCK_LIMIT_REACHED`).
- Created (appended last), edited (last write wins), reordered via the existing full-id-list reorder, deleted (positions compacted) — all under the page-row lock already taken by `PageBlockService`.
- Removed with its page (and lesson) by cascade.
- No state machine; no history.

## Front-end types (`lib/pageBlocks.ts`)

```ts
export type ButtonColor = "primary" | "blue" | "green" | "amber" | "red" | "slate";
export type ButtonSize = "SMALL" | "MEDIUM" | "LARGE";
export interface ButtonBlockContent { label: string; color: ButtonColor; size: ButtonSize }
export interface ButtonBlock { id: string; type: "BUTTON"; content: ButtonBlockContent }
// PageBlock = TextBlock | ImageBlock | ButtonBlock
```
