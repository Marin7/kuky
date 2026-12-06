# Research: Theory Lessons

## Decision 1 — Model the type as a column on `lessons`

- **Decision**: `lessons.kind VARCHAR(10) NOT NULL DEFAULT 'REGULAR' CHECK (kind IN ('REGULAR','THEORY'))` (V50). Existing rows become `REGULAR` via the default.
- **Rationale**: Theory lessons stay ordinary lessons (same ordering, move, delete, title-uniqueness, public routes). A column is the smallest change and satisfies FR-007 (no change for existing lessons).
- **Alternatives**: separate `theory_lessons` table (duplicates ordering/move/unit logic); boolean `is_theory` (less readable, hard to extend).

## Decision 2 — Single page = a normal `lesson_pages` row, auto-created

- **Decision**: creating a THEORY lesson inserts one page (title = lesson title, empty description) in the same transaction. Page create and delete on a THEORY lesson → `409 THEORY_LESSON_SINGLE_PAGE`. Page *update* (title/description) stays allowed; reorder of one page is a harmless no-op.
- **Rationale**: reuses the whole block pipeline (builder route `/panel/paginas/{pageId}`, layout, public rendering) with zero new content model.
- **Alternatives**: store blocks directly on the lesson (new FK and duplicated block endpoints); lazy-create the page on first edit (extra state; public view must handle "no page").

## Decision 3 — Allowed content is enforced server-side, mirrored in the UI

- **Decision**: pure rule `TheoryBlocks.isAllowed(type, parentType)`: top level `TEXT`, `IMAGE`, `GROUP`; inside a group `TEXT`, `IMAGE`. Checked in `PageBlockService.create` when the page's lesson is THEORY (rejection → 422 `VALIDATION_ERROR`, consistent with other type/shape refusals). Editing, deleting, layout and ungroup of existing blocks need no check (nothing disallowed can exist). The builder hides the disallowed **Añadir …** buttons (and per-group button/text-box adders) from `lessonKind`.
- **Rationale**: spec FR-005 / SC-004 require the API to refuse, not just hide; layout can't introduce new types so only `create` needs the guard.
- **Alternatives**: DB trigger/constraint across tables (heavy, hard to message); client-only gating (violates SC-004).

## Decision 4 — Immutable kind

- **Decision**: `kind` is accepted only on create; `UpdateLessonRequest` has no field for it and `moveToUnit` keeps it.
- **Rationale**: spec assumption; avoids converting a lesson that already has pages/activities.

## Decision 5 — Public rendering

- **Decision**: `GET /api/v1/lessons/{id}` already returns all pages; add `lesson.kind`. For THEORY the route renders the lone page's blocks under the lesson title/description, with no "Página X de N", prev/next, jump-to-page or page title; `?pagina=` is ignored and stripped via `replace`. Empty page → existing "no content yet" message.
- **Rationale**: no extra endpoint; client-side logic is a branch in the existing route.

## Decision 6 — Block limit

- **Decision**: keep the existing 100-block limit (spec assumption, SC-003).

## Decision 7 — i18n

- **Decision**: add strings to `es.ts`, `en.ts`, `ro.ts` (site has all three); Spanish "Teoría" is canonical.
