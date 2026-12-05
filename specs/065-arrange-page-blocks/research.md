# Research: Arrange Page Elements

## R1 — How to store rows

- **Decision**: add `row_index INT NOT NULL` to `lesson_page_blocks`; keep `display_order` as the global reading order (row-major). Invariants (maintained by the service under the page lock): `display_order` contiguous 0..n-1; `row_index` contiguous 0..r-1 and non-decreasing along `display_order`; ≤ 3 blocks share a `row_index`.
- **Rationale**: backfilling `row_index = display_order` makes every legacy block its own row, so legacy pages are identical (FR-007) and all existing code that orders by `display_order` (public view, admin list, compaction) keeps working. Reading order for phones is simply `display_order`.
- **Alternatives**: a separate `page_rows` table (extra table + FK + locking for no gain); a JSONB layout on `lesson_pages` (duplicates block ids, breaks cascade/ON DELETE integrity, can drift from the blocks); a `column_index` per block (redundant with order within row).

## R2 — Replace or keep the reorder endpoint

- **Decision**: replace `PUT …/blocks/order` with `PUT …/blocks/layout` taking `{rows:[[id…],…]}`; migrate the front-end and tests; delete the old endpoint.
- **Rationale**: a flat id list cannot express rows, and leaving it would let a client write a layout that silently breaks the `row_index` invariants. The only consumer is the page builder (constitution: no dead code, YAGNI).
- **Alternatives**: keep `/order` as "every block its own row" (extra surface nobody uses); add a second endpoint beside it (two ways to write one thing).

## R3 — Validation and concurrency

- **Decision**: pure `PageLayout.validate(rows, existingIds)` → 422 `VALIDATION_ERROR` for a missing/extra/duplicate id, an empty row, or a row over 3. `PageBlockService.applyLayout` locks the page row first (same as every block mutation), validates, then rewrites `display_order`/`row_index` in one transaction. Last write wins.
- **Rationale**: same shape as the existing reorder (full list, mismatch → 422); the pure helper is unit-testable without a database, which matters because integration tests are CI-only.

## R4 — Drag-and-drop library

- **Decision**: use **`@dnd-kit/core`** with `PointerSensor` (activation distance 6 px) and `pointerWithin` collision detection; custom droppable zones, not `@dnd-kit/sortable`.
- **Rationale**: the packages are already declared and installed (no new dependency), accessible, SSR-safe when used in client event paths, and cancel on Escape. `sortable` models a single list; our targets are two-dimensional (between rows vs. beside a block), which explicit drop zones express directly and unambiguously. The 6 px activation distance covers "accidental drag does nothing" (spec edge case).
- **Alternatives**: native HTML5 drag-and-drop (poor drop-indicator control, no Escape/cancel semantics, flaky on touch); `sortable` with nested containers (complex, ambiguous "beside" semantics); a new library (rejected: Simplicity).

## R5 — Drop targets and indicators

- **Decision**: while a drag is active show (a) a thin full-width zone between every pair of rows plus top and bottom ("own row at this position") and (b) a left and a right half-overlay on every block that is not the dragged one ("insert beside"). Beside zones are omitted for a row already holding 3 blocks (unless the dragged block is already in that row) and for the dragged block itself; the first time such a drop is attempted the teacher sees why via a short hint shown while dragging ("Máximo 3 por fila"). The active zone is highlighted (primary-colored line / tinted half).
- **Rationale**: matches spec scenarios US2-1…3, FR-005; unambiguous, testable.

## R6 — Moves without dragging (FR-002)

- **Decision**: keep the existing ↑/↓ buttons and add ←/→ plus "join previous row" / "separate" on each block, all computed by pure functions in `lib/pageLayout.ts` and saved through the same layout call:
  - ↑/↓: if the block shares a row, move it alone to a new row just above/below its row; otherwise swap its row with the adjacent row.
  - ←/→ (only in rows of 2–3): swap with the neighbour in the row.
  - Join previous/next row (only when that row has < 3 blocks and the block is alone-or-not): put the block at the end/start of the adjacent row.
  - Separate: move the block into its own row just after its row (only in rows of 2–3).
- **Rationale**: every drag outcome (own row at any index, beside any block) is reachable by repeated button actions, satisfying SC-006 with plain buttons that work with keyboards and screen readers; no custom keyboard-sensor coordinate logic needed.

## R7 — Optimistic save, failure, in-flight guard

- **Decision**: on drop/button action compute the new rows locally, update state immediately, call the layout endpoint, replace state with the response. On error: reload the list from the server and show an error (FR-006). While the request is in flight call `onDirtyChange(true)` (raising the existing router blocker + `beforeunload`), disable drag sensors, and disable move buttons (FR-015). Dragging is also disabled while a block editor is open (`busy`), as moves are today, so an unsaved text edit is never raced.
- **Rationale**: reuses the builder's existing dirty-guard plumbing; no new "unsaved" concept (spec Q1 = save on drop).

## R8 — Public rendering and responsiveness

- **Decision**: `BlockRenderer` groups blocks by `row` (sorted by array order) and renders each group in a container `grid grid-cols-1 gap-6 sm:grid-cols-{n}` with `items-start` and `min-w-0` cells (static class map for n = 1…3, no dynamic class names). Below 640 px every row is one column in `display_order`. Cells center buttons as today; images keep `max-w-full`/natural size and shrink with the cell; text re-wraps.
- **Rationale**: pure CSS, SSR-safe, no JS measurement; satisfies FR-008/009 and SC-005. The `sm` breakpoint is the project's existing phone/tablet split.

## R9 — Frontend testing

- **Decision**: no test runner exists in `front-end/`; do not add one for this feature. Layout logic is kept pure in `lib/pageLayout.ts`, and the backend `PageLayout` mirrors its validity rules. Verification = type-check/lint/build + the manual quickstart in a browser (constitution requirement).
- **Alternatives**: introduce Vitest (a new dev dependency and config for a single module — revisit if the resize follow-up adds more layout logic).
