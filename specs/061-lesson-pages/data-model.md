# Data Model: Lesson Pages

## Table `lesson_pages` (migration `V38__lesson_pages.sql`)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID PK, default `gen_random_uuid()` | stable id |
| `lesson_id` | UUID NOT NULL → `lessons(id)` **ON DELETE CASCADE** | owning lesson |
| `title` | VARCHAR(100) NOT NULL | `CHECK (length(btrim(title)) > 0)` |
| `description` | VARCHAR(300) NOT NULL DEFAULT '' | may be empty |
| `display_order` | INT NOT NULL | contiguous 0..n-1 per lesson, kept by the app; shown as page 1..n |
| `created_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |
| `updated_at` | TIMESTAMPTZ NOT NULL DEFAULT now() | |

Index: `lesson_pages_lesson_order_idx (lesson_id, display_order)`. No unique constraint on title or order.

## Rules

- **Limit**: ≤ 50 rows per `lesson_id`, enforced in `LessonPageService` under the lesson row lock (`409 LESSON_PAGE_LIMIT_REACHED`).
- **Create**: appended with `display_order = count`.
- **Delete**: row removed, remaining rows compacted to 0..n-1 (relative order kept).
- **Update**: title/description only; `display_order` never changes.
- **Lesson delete**: cascades. **Lesson move to another unit**: `lessons.unit_id` changes only; pages untouched.
- **Existing lessons**: zero pages, no backfill.

## Java model

`LessonPage(UUID id, UUID lessonId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` (record, mirrors `Lesson`).
