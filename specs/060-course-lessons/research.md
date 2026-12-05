# Research: Unit Lessons

## Decisions

1. **Lesson identity — UUID primary key.** Matches units and other content tables; stable target for future slides (FR-015). Alternative (serial int) rejected: leaks counts, no advantage.

2. **Parent — `unit_id` FK to `units(id)` with `ON DELETE RESTRICT`.** Course is derived through the unit (clarification 1); no `course_id` column, so a lesson can never disagree with its unit. RESTRICT is the DB-level guarantee behind FR-017.

3. **Ordering — `display_order` per unit, contiguous 0..n-1.** Same scheme as units: new lessons get `count(unit)`; reorder takes the full ordered id list for one unit (set mismatch → 422); delete and move re-compact the affected unit(s).

4. **Concurrency — lock the owning unit row (`SELECT … FOR UPDATE`) in mutating transactions.** Units are few and rarely written, so the row is a cheap mutex per unit; a move locks both units in UUID order to avoid deadlocks. A lesson move between courses needs no course lock because order is per unit.

5. **Unit delete guard.** `UnitService.delete` locks the unit row, then deletes; if the FK fires (`DataIntegrityViolationException`) it throws `UnitHasLessonsException` → `409 UNIT_HAS_LESSONS` ("move or delete its lessons first"). Rationale: no `units → lessons` package dependency, and the DB closes the race with a concurrent lesson create (which also locks the unit row). Alternative (pre-count query in `UnitService`) rejected: creates a package cycle and still needs the FK as a backstop.

6. **Moving a unit to another course** already works unchanged: lessons follow the unit because they reference it by id.

7. **Title uniqueness — unique index on `(unit_id, lower(title))`**, pre-checked in the service for a friendly `409 DUPLICATE_LESSON_TITLE` (same pattern as units). Titles trimmed before save.

8. **Validation limits — title ≤ 100, description ≤ 300, both `@NotBlank`** (spec assumption, matches units). Bean validation → 400; reorder mismatch → 422.

9. **API shape.** Admin: one flat `GET /api/v1/admin/lessons` (all lessons, ordered by unit then position) — the tab already loads courses and units and groups client-side, avoiding N+1 requests; writes are per lesson/unit. Public: `GET /api/v1/units/{unitId}/lessons` returning the unit (with course id/name for the back-link) and its ordered lessons; `SecurityConfig` gets one extra `permitAll` GET matcher.

10. **Public URL — `/unidades/{unitId}`** (UUID id, flat route). Simpler than nesting under `/cursos/{courseId}/…` and stays valid if a unit moves to another course; the page links back to its current course.

11. **Delete lesson — hard delete** (spec assumption); re-compact the unit's order. Revisit when slides exist.

12. **Admin UI.** New "Lecciones" tab: course selector → unit selector → that unit's lesson list with create/edit/reorder (up/down)/move (course+unit pickers)/delete-with-confirm, mirroring `UnitsTab`. Empty-units case shows a hint pointing to the Units tab (US1 scenario 5).
