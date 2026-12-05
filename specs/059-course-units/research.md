# Research: Course Units

## Decisions

1. **Unit identity — UUID primary key**
   - Rationale: matches other content tables (testimonials, homework); stable target for future lessons/progress (FR-013). Alternatives: serial int (leaks counts, no advantage); slug id like courses (titles are editable, so a slug would drift).

2. **Ordering — `display_order` per course, rewritten as a contiguous 0..n-1 sequence**
   - New units get `max+1`; reorder takes the full ordered id list for one course and must contain exactly that course's units (otherwise 422); delete and move re-compact the affected course(s).
   - Alternatives: fractional/gap ordering (more complexity than ≤ tens of rows warrants); linked list (hard to query).

3. **Concurrency — lock the owning course row (`SELECT … FOR UPDATE`) inside mutating transactions**
   - Rationale: courses are only 4 rows and never written, so they are a free, cheap mutex; two simultaneous creates/reorders/moves cannot produce duplicate or conflicting positions (spec edge case). A `UNIQUE (course_id, display_order) DEFERRABLE INITIALLY DEFERRED` constraint was rejected as redundant given the lock and awkward with re-compacting.

4. **Title uniqueness — unique index on `(course_id, lower(title))`**
   - Enforced at DB level and pre-checked in the service for a friendly `409 DUPLICATE_UNIT_TITLE`. Titles are trimmed before saving. Matches FR-005 (case-insensitive, per course). Moving a unit to a course that already has that title → same 409.

5. **Validation limits — title ≤ 100, description ≤ 300, both `@NotBlank`**
   - Spec assumptions. Bean validation failures → 400 `VALIDATION_ERROR`, per the project's existing error convention; reorder-set mismatch → `IllegalArgumentException` → 422.

6. **Delete — hard delete (clarification 2)**
   - `DELETE FROM units`, then re-compact the course's order. A later lessons feature adds an FK and a "has lessons" rule; nothing here blocks that.

7. **API shape**
   - Public: extend existing `GET /api/v1/courses/{id}` so `units` becomes `[{id,title,description}]` ordered; no new public endpoint, `SecurityConfig` needs no change (already `permitAll` for `GET /api/v1/courses/**`).
   - Admin: new endpoints under `/api/v1/admin/**` (already `hasRole("ADMIN")`), so FR-011 needs no security change. Details in [contracts/api.md](contracts/api.md).
   - Rejected: a public `GET /units` list — nothing needs it.

8. **Front-end — new "Unidades" tab, course selector at top of the tab**
   - Single tab: choose a course (A1–B2), see its units, create/edit via a dialog, up/down buttons for reorder (no drag-and-drop dependency; simplest and keyboard-accessible), "move to course" select in the edit dialog, delete with confirm dialog. Course names come from the public `getCourses()`.
   - Public page: `/cursos/$courseId` already renders a units section with an empty state; it will map real units into it.

9. **Existing working-tree state**
   - Index contains stale staged entries (`CourseAdminController`, `CoursesTab.tsx`, etc.) that are absent from the working tree — remnants of a rejected course-admin attempt. They are unrelated to this feature (FR-014: courses stay read-only) and must not be committed with it.
