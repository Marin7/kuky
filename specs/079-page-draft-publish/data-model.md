# Data Model: Draft and Publish for Lesson Pages (079)

Migration: `back-end/src/main/resources/db/migration/V58__page_draft_publish.sql` (see research R1, R8).

## `lesson_pages` (changed)

The existing `title` and `description` are now the **draft** title and description.

| Column | Type | Notes |
|--------|------|-------|
| `published_title` | `varchar(100)` NULL | Title visitors see; NULL while never published |
| `published_description` | `varchar(300)` NULL | Description visitors see (`''` when empty) |
| `published_at` | `timestamptz` NULL | Last publish time; **NULL = never published (Borrador)** |
| `has_unpublished_changes` | `boolean NOT NULL DEFAULT false` | Set by every draft mutation; cleared by publish/discard |

**Constraint**: `CHECK (published_at IS NULL OR published_title IS NOT NULL)`.

**Backfill (V58)**: `published_title = title`, `published_description = description`, `published_at = now()`, `has_unpublished_changes = false` for every existing row.

**New pages**: inserted with `published_at` NULL. This includes the automatic page of a theory lesson.

### Derived state (`LessonPageStatus`, Java enum and TS union)

| Status | Condition | UI label |
|--------|-----------|----------|
| `DRAFT` | `published_at IS NULL` | Borrador |
| `CHANGED` | `published_at IS NOT NULL AND has_unpublished_changes` | Cambios sin publicar |
| `PUBLISHED` | `published_at IS NOT NULL AND NOT has_unpublished_changes` | Publicada |

### Transitions

```text
            create page
                │
                ▼
            ┌───────┐  edit (flag stays meaningless)
            │ DRAFT │◄──────┐
            └───┬───┘───────┘
        publish │
                ▼
          ┌───────────┐   edit    ┌─────────┐
          │ PUBLISHED │──────────►│ CHANGED │◄─┐ edit
          └───────────┘◄──────────└────┬────┘──┘
                ▲   publish / discard  │
                └──────────────────────┘
```

- There is no transition back to `DRAFT` (no unpublish, per Clarifications).
- Publishing in `PUBLISHED` is idempotent: it re-copies the same content.
- Discard in `DRAFT` → `409 LESSON_PAGE_NOT_PUBLISHED`.
- Delete removes the page in any state, together with both versions (FK cascade).

## `lesson_page_blocks` (unchanged structure, now = draft blocks)

No column changes. All existing rules (types, limits, groups, rows, links, `image_id` RESTRICT) apply as before. Every mutation now also calls `markDraftChanged(page)`.

## `lesson_page_published_blocks` (new)

A mirror of `lesson_page_blocks`, holding each page's published blocks. Rows are written **only** by publish (copied from the draft) and read by public paths and discard.

| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid PRIMARY KEY` | **Same id** as the draft block it was copied from |
| `lesson_page_id` | `uuid NOT NULL` FK `lesson_pages(id)` **ON DELETE CASCADE** | |
| `parent_block_id` | `uuid NULL` FK `lesson_page_published_blocks(id)` **ON DELETE CASCADE** | Group membership |
| `type` | `varchar NOT NULL` | No type CHECK: the copy comes from validated draft rows (R8) |
| `content` | `jsonb NOT NULL` | Full admin content (answer keys included). Only `publicContent()` leaves the server publicly |
| `image_id` | `uuid NULL` FK `lesson_images(id)` **ON DELETE RESTRICT** | Keeps published images undeletable (FR-019) |
| `display_order` | `int NOT NULL` | Scoped as in the draft (top level / per group) |
| `row_index` | `int NOT NULL` | Scoped as in the draft |
| `created_at` / `updated_at` | `timestamptz NOT NULL` | Copied |

**Indexes**: `(lesson_page_id)`, `(parent_block_id)`, `(image_id)`.

**Backfill (V58)**: `INSERT INTO lesson_page_published_blocks SELECT <same columns> FROM lesson_page_blocks`.

## `lesson_page_completions` (unchanged)

The table still references `lesson_pages(id)`, i.e. the page, not a version, so completions survive republish and discard. Inserts are refused, with a 404, for pages with `published_at IS NULL`.

## `lesson_images` (unchanged)

`usage_count` and the "in use" places are computed across both block tables (R5).

## Java model touch points

- `LessonPage` record: add `publishedTitle`, `publishedDescription`, `publishedAt`, `hasUnpublishedChanges`, plus `status()`.
- `PageBlock` record: unchanged; rows of either table map to it.
- `BlockSet` enum (`DRAFT`, `PUBLISHED`) → table name, used by the read methods of `PageBlockRepository`.
