# Data Model: Page Content Blocks

## Table `lesson_page_blocks` (migration `V39__lesson_page_blocks.sql`)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK, default `gen_random_uuid()` | stable id |
| `lesson_page_id` | UUID NOT NULL → `lesson_pages(id)` **ON DELETE CASCADE** | owning page |
| `type` | VARCHAR(20) NOT NULL | `CHECK (type IN ('TEXT'))`; later specs widen the check |
| `content` | JSONB NOT NULL | type-specific payload; for `TEXT`, the normalized document (below) |
| `display_order` | INT NOT NULL | contiguous 0..n-1 per page, kept by the app; shown as block 1..n |
| `created_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |
| `updated_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |

Index: `lesson_page_blocks_page_order_idx (lesson_page_id, display_order)`. No unique constraint on order (the app maintains it under the page row lock), mirroring `lesson_pages`.

## `TEXT` content document

```json
{ "type": "doc", "content": [
  { "type": "heading", "attrs": { "level": 2 }, "content": [ { "type": "text", "text": "Los verbos" } ] },
  { "type": "paragraph", "content": [
      { "type": "text", "text": "Mira " },
      { "type": "text", "text": "esto", "marks": [ { "type": "bold" } ] },
      { "type": "text", "text": " y ", "marks": [] },
      { "type": "text", "text": "esta lección", "marks": [ { "type": "link", "attrs": { "href": "/lecciones/…" } } ] } ] },
  { "type": "bulletList", "content": [
      { "type": "listItem", "content": [ { "type": "paragraph", "content": [ { "type": "text", "text": "yo hablo" } ] } ] } ] }
] }
```

Allowed after normalization (anything else is unwrapped/dropped):

| Kind | Values |
|------|--------|
| Block nodes | `paragraph`, `heading` (level **2** or **3** only), `bulletList`, `orderedList`, `listItem` |
| Inline | `text`, `hardBreak` |
| Marks | `bold`, `italic`, `link` (`attrs.href`) |
| Link `href` | `http://`, `https://`, `mailto:`, `tel:`, or a same-site path starting with exactly one `/` |

## Rules

- **Limit**: ≤ 30 rows per `lesson_page_id`, enforced in `PageBlockService` under the page row lock (`409 LESSON_PAGE_BLOCK_LIMIT_REACHED`).
- **Text validity**: visible text (sum of text-node lengths after normalization) must be 1–10,000 characters, else `422 VALIDATION_ERROR`.
- **Create**: appended with `display_order = count`.
- **Update**: replaces `content` and `updated_at` only; `display_order`/`type` never change.
- **Delete**: row removed, remaining rows compacted to 0..n-1.
- **Reorder**: request carries the page's full ordered id list; mismatch (missing, extra, duplicate) → `422`.
- **Page delete**: cascades to its blocks. **Lesson move to another unit**: `lessons.unit_id` changes only; pages and blocks untouched.
- **Existing pages**: zero blocks, no backfill.

## Java model

`PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content, int displayOrder, Instant createdAt, Instant updatedAt)` (record, mirrors `LessonPage`). `RichTextDocument` is a static helper (`normalize`, `visibleLength`, `isSafeHref`) so the same rules can be unit-tested without Spring.
