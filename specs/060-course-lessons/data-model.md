# Data Model: Unit Lessons

## `lessons` (new — `V37__lessons.sql`)

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID, PK, default `gen_random_uuid()` | Stable identity for future slides |
| `unit_id` | UUID, NOT NULL, FK → `units(id)` **ON DELETE RESTRICT** | Exactly one owning unit (FR-001); blocks unit delete while lessons exist (FR-017) |
| `title` | VARCHAR(100), NOT NULL | Trimmed; non-blank |
| `description` | VARCHAR(300), NOT NULL | Trimmed; non-blank |
| `display_order` | INT, NOT NULL | Contiguous 0..n-1 within a unit |
| `created_at` | TIMESTAMPTZ, NOT NULL, default `now()` | |
| `updated_at` | TIMESTAMPTZ, NOT NULL, default `now()` | Set on edit/move |

**Indexes / constraints**
- `UNIQUE (unit_id, lower(title))` — FR-006 (`lessons_unit_title_unique`)
- `INDEX (unit_id, display_order)` — ordered listing per unit
- `CHECK (length(btrim(title)) > 0 AND length(btrim(description)) > 0)`

## Relationships

- `Course 1 ─── * Unit 1 ─── * Lesson`. The course of a lesson is `lesson → unit → course`; no `course_id` on `lessons`.
- Future: `Slide * ─── 1 Lesson` (out of scope; will FK `lessons(id)`).

## Rules / transitions

- **Create**: appended at `display_order = count(unit)`.
- **Edit**: title/description only.
- **Reorder**: request lists all lesson ids of one unit in the new order; set must match exactly, else 422.
- **Move**: `unit_id` changes (any course), lesson appended to the target unit, source unit re-compacted; duplicate title in target → 409; same unit is a no-op.
- **Delete**: hard delete, remaining lessons re-compacted.
- **Unit delete**: refused with `409 UNIT_HAS_LESSONS` while it has lessons; a unit moved to another course keeps its lessons.
- All mutations run in one transaction that first locks the affected unit row(s) (`FOR UPDATE`, ordered by id when two).

## Java model

`Lesson(UUID id, UUID unitId, String title, String description, int displayOrder, Instant createdAt, Instant updatedAt)` — a record, like `Unit`.
