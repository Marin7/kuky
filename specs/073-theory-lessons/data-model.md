# Data Model: Theory Lessons

## `lessons` (changed)

| Column | Type | Notes |
|--------|------|-------|
| `kind` | `VARCHAR(10) NOT NULL DEFAULT 'REGULAR'` | `CHECK (kind IN ('REGULAR','THEORY'))`; set at creation, never updated |

Everything else (unit FK, title/description, `display_order`, title uniqueness per unit) is unchanged. Migration `V50__lesson_kind.sql`; existing rows become `REGULAR`.

## Invariants (application-enforced, under the existing lesson/page row locks)

- A `THEORY` lesson has **exactly one** `lesson_pages` row: created with the lesson, never added to or deleted (except by deleting the lesson, which cascades as today).
- A `THEORY` lesson's page contains only blocks of type `TEXT`, `IMAGE`, `GROUP`; children of a group are `TEXT`/`IMAGE` only. Never `ACTIVITY`, `FILL_ANSWER`, `TRUE_FALSE`, `DRAG_DROP`, `BUTTON`, `TEXT_INPUT`.
- Moving a lesson to another unit/course keeps `kind`, page and blocks.

## State / lifecycle

No state transitions: `kind` is fixed at creation.

## Entities

- **Lesson** — `{id, unitId, title, description, kind, displayOrder, createdAt, updatedAt}`; `LessonKind` enum `REGULAR | THEORY`.
- **Theory page** — an ordinary `LessonPage` of a THEORY lesson (no new entity).
