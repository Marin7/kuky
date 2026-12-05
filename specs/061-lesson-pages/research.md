# Research: Lesson Pages

## Decision 1 — Where pages live (package)
- **Decision**: Inside the existing `lessons` package (`LessonPage*` classes), not a new top-level package.
- **Rationale**: Pages are children of lessons with the same lifecycle; the units/courses breadcrumb data is already wired there. A new package would add a cycle-free but pointless boundary.
- **Alternatives**: `pages` top-level package (rejected: YAGNI; can be split out when the page builder grows).

## Decision 2 — Cascade on lesson delete
- **Decision**: `lesson_pages.lesson_id REFERENCES lessons(id) ON DELETE CASCADE`.
- **Rationale**: Spec (FR-017) says deleting a lesson removes its pages, and pages have no independent value. `LessonService.delete` needs no change. Moving a lesson updates `unit_id` only, so pages follow automatically.
- **Alternatives**: RESTRICT like units→lessons (rejected: would force the teacher to delete every page before a lesson); app-level delete (rejected: duplicates what the FK does atomically).

## Decision 3 — Ordering and the 50-page limit
- **Decision**: `display_order` contiguous 0..n-1 per lesson, appended on create, compacted after delete. Every mutation locks the lesson row (`SELECT … FOR UPDATE`, new `LessonRepository.lockLesson`), then counts pages; ≥50 → `409 LESSON_PAGE_LIMIT_REACHED`.
- **Rationale**: Same proven pattern as units/lessons; the lock serializes racing creates so the limit can't be exceeded (SC-007) and positions never duplicate. No UNIQUE on `(lesson_id, display_order)` so compaction can't trip over itself mid-update; a plain index covers reads.
- **Alternatives**: DB CHECK/trigger for the limit (rejected: overkill, app lock is sufficient and consistent with the codebase); unique deferrable constraint (rejected: no reorder feature needs it).

## Decision 4 — Public read shape
- **Decision**: `GET /api/v1/lessons/{lessonId}` returns the lesson, its unit/course breadcrumb, and **all pages** (ordered) in one response.
- **Rationale**: ≤50 rows of ≤400 chars → trivial payload. One request means instant next/previous, trivial handling of "no content yet", and clamping of out-of-range page numbers in the UI with no extra calls. A page deleted while a visitor reads gets clamped on the next load.
- **Alternatives**: one endpoint per page (rejected: N requests, more states, no benefit); separate pages endpoint (rejected: two round trips for one screen).

## Decision 5 — Per-page address
- **Decision**: Route `/lecciones/{lessonId}` with an optional `pagina` search param (1-based). Navigation uses router search updates (pushes history entries), so reload, back/forward and shared links work. Invalid values (non-number, <1, >count) are clamped to the nearest valid page and the URL is replaced.
- **Rationale**: Matches FR-004a with no extra routes. Search param validation is built into TanStack Router; SSR is unaffected since data loads in `useEffect` like the unit page.
- **Alternatives**: path segment `/lecciones/{id}/{n}` (rejected: two route files and awkward clamping redirects for the same result).

## Decision 6 — Admin UI placement
- **Decision**: A "Páginas" button on each lesson row of the existing Lecciones tab opens `LessonPagesDialog` (list of that lesson's pages, create/edit form, delete with confirmation). Admin page data comes from `GET /admin/lessons/{id}/pages`.
- **Rationale**: Spec assumes editing lives in the Lecciones tab reusing lesson selection; a dialog avoids another route and keeps context.
- **Alternatives**: separate admin route per lesson (rejected: more navigation for 3 fields).

## Decision 7 — Validation and fields
- **Decision**: Title `@NotBlank @Size(max=100)`, description `@Size(max=300)` and may be empty (stored as `''`, `NOT NULL DEFAULT ''`). Values trimmed server-side. No uniqueness rule on titles.
- **Rationale**: Matches FR-015; the user never asked for unique page titles, and duplicates like "Ejercicio" are plausible.

## Decision 8 — Existing lessons
- **Decision**: No backfill. Existing lessons simply have zero pages and show the "no content yet" state (spec US3 scenario 3).
