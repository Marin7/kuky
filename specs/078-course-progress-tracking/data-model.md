# Data Model: Course Progress Tracking

## New table — `lesson_page_completions` (Flyway `V57__lesson_page_completions.sql`)

| Column | Type | Rules |
|--------|------|-------|
| `user_id` | `UUID NOT NULL` | FK `users(id)` **ON DELETE CASCADE** (account deleted → its progress goes, FR-023) |
| `lesson_page_id` | `UUID NOT NULL` | FK `lesson_pages(id)` **ON DELETE CASCADE** (page, or its lesson, deleted → completion goes) |
| `completed_at` | `TIMESTAMPTZ NOT NULL DEFAULT now()` | First completion moment; never updated |

- **Primary key** `(user_id, lesson_page_id)`: at most one completion per account and page (FR-004).
- **Index** on `(lesson_page_id)`, for the FK cascade and for counts by page. The primary key already covers lookups by user.
- No `UPDATE`/`DELETE` path exists in the application. Rows are only inserted (`ON CONFLICT DO NOTHING`) or removed by cascade.

## Derived values (never stored)

Every count is computed at read time over the **current** hierarchy `lesson_pages → lessons (unit_id) → units (course_id)`. Moving a lesson or unit therefore moves its pages' completions too, and only existing pages ever count (FR-020).

| Value | Definition |
|-------|-----------|
| Lesson progress | `completed` = this user's completions among the lesson's pages; `total` = the lesson's page count |
| Unit progress | the same over all pages of all lessons of the unit |
| Course progress | the same over all pages of all units of the course |
| `isCompleted` (client) | `total > 0 && completed == total` |
| No content | `total == 0`: no bar or percentage is shown (FR-019) |

## Changed public value — `LessonViewResponse.LessonInfo.nextLessonId`

`UUID | null`: the next lesson of the same unit, by `display_order`, that has ≥ 1 page. It is `null` when no such lesson follows, and **Continuar** then leads to the unit page. Computed in `LessonPageService.getLessonView` through a new `LessonRepository.findNextNonEmptyLessonId(unitId, displayOrder)`.

## Client-only state (not stored, FR-015)

| State | Where | Lifetime |
|-------|-------|----------|
| Done activity ids of the current page | `PageCompletionProvider` | Mounted with `key={page.id}`; reset on every page change and reload |
| Completed page ids of the current lesson | lesson route (from `GET /me/progress/lessons/{id}`, then updated after each successful PUT) | Per lesson load |

### Activity done rule (FR-012, clarification Q1)

| Block type | Done when its provider status is |
|------------|--------------------------------|
| `ACTIVITY` | `correct` |
| `FILL_ANSWER` | `correct` or `revealed` |
| `MULTI_BLANK` | `correct` |
| `MATCHING` | `correct` or `revealed` |
| `DRAG_DROP_LINKED` | `correct` |

**Continuar** is enabled ⇔ signed in ∧ a page is shown (the lesson has ≥ 1 page; a page without blocks still counts) ∧ every id in `requiredActivityIds(page.blocks)` is done ∧ no save is in flight. This applies on already-completed pages too (clarification Q5).
