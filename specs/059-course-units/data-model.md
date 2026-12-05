# Data Model: Course Units

## `units` (new — `V36__units.sql`)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID, PK, default `gen_random_uuid()` | Stable identity for future lessons/progress |
| `course_id` | VARCHAR(8), NOT NULL, FK → `courses(id)` | Exactly one owning course (FR-001). No cascade: courses are never deleted |
| `title` | VARCHAR(100), NOT NULL | Trimmed; non-blank |
| `description` | VARCHAR(300), NOT NULL | Trimmed; non-blank |
| `display_order` | INT, NOT NULL | Contiguous 0..n-1 within a course |
| `created_at` | TIMESTAMPTZ, NOT NULL, default `now()` | |
| `updated_at` | TIMESTAMPTZ, NOT NULL, default `now()` | Set on edit/move |

**Indexes / constraints**
- `UNIQUE (course_id, lower(title))` — FR-005 (`units_course_title_unique`)
- `INDEX (course_id, display_order)` — ordered listing per course
- `CHECK (length(btrim(title)) > 0 AND length(btrim(description)) > 0)`

## Relationships

- `Course 1 ─── * Unit` (courses table unchanged; no new column on `courses`).
- Future: `Lesson * ─── 1 Unit`, `StudentUnitProgress * ─── 1 Unit` (out of scope; they will FK `units(id)`).

## Rules / transitions

- **Create**: appended at `display_order = count(course)`.
- **Edit**: title/description only; position and course unchanged.
- **Reorder**: request lists all unit ids of one course in the new order; set must match exactly, else 422.
- **Move**: `course_id` changes, unit appended to the target course, source course re-compacted; duplicate title in target → 409. Moving to its current course is a no-op.
- **Delete**: hard delete, remaining units of the course re-compacted.
- All mutations run in one transaction that first locks the affected course row(s) (`FOR UPDATE`, ordered by id when two).

## Java model

`Unit(UUID id, String courseId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` — a record, like `Course`.
