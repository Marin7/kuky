# Tasks: Arrange Page Elements (Drag-and-Drop and Side-by-Side)

**Input**: Design documents from `/specs/065-arrange-page-blocks/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Included as planned in plan.md — one pure unit test (runs locally) and integration tests (CI only, skipped locally per `CLAUDE.md`). The front-end has no test runner; it is verified with lint/build plus the manual quickstart in a browser.

**Organization**: Grouped by user story. US1 (drag to reorder) and US2 (side by side) are both P1 but US2 builds on US1's drag plumbing; US3 (public rendering) is P2.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1, US2, US3

## Path Conventions

Web application: `back-end/src/main/java/com/kuky/backend/lessons/…`, `back-end/src/main/resources/db/migration/`, `back-end/src/test/java/com/kuky/backend/lessons/`, `front-end/src/…`.

---

## Phase 1: Setup

- [x] T001 Confirm `@dnd-kit/core` and `@dnd-kit/utilities` resolve in `front-end/node_modules` (already declared in `front-end/package.json`; run `npm install` in `front-end/` only if missing) — add no new dependency

---

## Phase 2: Foundational (blocks every user story)

**Purpose**: row storage, the layout endpoint, and the shared front-end layout types/functions.

- [x] T002 Add migration `back-end/src/main/resources/db/migration/V42__lesson_page_block_rows.sql`: add `row_index INT`, backfill `row_index = display_order`, set `NOT NULL`, add `CHECK (row_index >= 0)` (see data-model.md)
- [x] T003 [P] Create pure validator `back-end/src/main/java/com/kuky/backend/lessons/service/PageLayout.java` with `MAX_PER_ROW = 3` and `validate(List<List<UUID>> rows, Set<UUID> existingIds)` throwing `IllegalArgumentException` (Spanish message, like the old reorder) for: empty row, row over 3, repeated id, missing or unknown id, empty `rows` while blocks exist
- [x] T004 [P] Create unit test `back-end/src/test/java/com/kuky/backend/lessons/PageLayoutTest.java` covering accept (single rows, rows of 2 and 3, empty page with `[]`) and every rejection case in T003
- [x] T005 Add `rowIndex` to the record in `back-end/src/main/java/com/kuky/backend/lessons/model/PageBlock.java`
- [x] T006 Update `back-end/src/main/java/com/kuky/backend/lessons/repository/PageBlockRepository.java`: map `row_index` in `BLOCK_MAPPER`; make `insert` set `row_index` to `COALESCE(MAX(row_index)+1, 0)` of the page; add `setPosition(UUID id, int displayOrder, int rowIndex)` replacing `setOrder`
- [x] T007 Replace the DTO `back-end/src/main/java/com/kuky/backend/lessons/dto/ReorderPageBlocksRequest.java` with `PageLayoutRequest.java` (`@NotNull List<List<UUID>> rows`); add `int row` (1-based) to `PageBlockAdminResponse.java` and `PageBlockResponse.java`
- [x] T008 Update `back-end/src/main/java/com/kuky/backend/lessons/service/PageBlockService.java`: replace `reorder` with `applyLayout(UUID pageId, List<List<UUID>> rows)` (lock page → `PageLayout.validate` → `setPosition` for every block with row-major `display_order` and its row number → return list); make `compact` renumber `display_order` 0..n-1 **and** rows 0..r-1 keeping grouping; include `row` (`rowIndex + 1`) in `toAdmin`
- [x] T009 [P] Update `back-end/src/main/java/com/kuky/backend/lessons/service/LessonPageService.java` so the public `PageBlockResponse` carries `row`
- [x] T010 Update `back-end/src/main/java/com/kuky/backend/lessons/controller/PageBlockAdminController.java`: replace `PUT /lesson-pages/{pageId}/blocks/order` with `PUT /lesson-pages/{pageId}/blocks/layout` taking `PageLayoutRequest` (path stays under `/api/v1/admin/**`, so `SecurityConfig` needs no change)
- [x] T011 Move the existing reorder tests in `back-end/src/test/java/com/kuky/backend/lessons/PageBlockIntegrationTest.java` (≈ lines 214, 295, 317) to the `/blocks/layout` endpoint with `{rows:[[id],[id],…]}` payloads, keeping their intent (persists and is visible to visitors; mismatched/missing/duplicate ids → 422; non-teacher refused)
- [x] T012 [P] Extend `front-end/src/lib/pageBlocks.ts`: add `row: number` to the block types (public and admin), a `groupIntoRows<T extends {row:number}>(blocks: T[]): T[][]` helper, and `saveLayout(pageId, rows: string[][])` calling `PUT /admin/lesson-pages/{pageId}/blocks/layout`; remove `reorderBlocks`
- [x] T013 [P] Create `front-end/src/lib/pageLayout.ts` (pure, no React): `MAX_PER_ROW = 3` (comment: mirrors `PageLayout.MAX_PER_ROW`, keep identical) and layout operations on `string[][]` that always drop empty rows — `moveToNewRow(rows, id, rowIndex)`, `moveBeside(rows, id, targetId, side)` (returns `null` when the target row would exceed 3 and the dragged block is not already in it), `moveUp`, `moveDown`, `moveLeft`, `moveRight`, `joinPreviousRow`, `joinNextRow`, `separate`, per research.md R6 — implemented without a separate `separate` function: ↑/↓ on a block in a shared row already put it alone above/below its row
- [x] T014 [P] Add the new i18n strings under `pageBlocks` in `front-end/src/i18n/locales/es.ts`, `en.ts` and `ro.ts`: drag handle label, move left/right, join previous/next row, separate, row-full hint ("Máximo 3 por fila"), layout save error, drop-zone labels

**Checkpoint**: back-end builds, `./gradlew test --tests "*PageLayoutTest"` passes, existing pages load with `row == position`.

---

## Phase 3: User Story 1 — Teacher reorders elements by dragging (Priority: P1) 🎯 MVP

**Goal**: drag any block to a new place in the vertical flow, saved immediately; works without dragging via buttons.

**Independent Test**: open a page with a text block, an image and a button; drag the button to the top; reload the builder and the public page and confirm the same order. Escape/short drags change nothing.

- [x] T015 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/PageBlockLayoutIntegrationTest.java` (CI): valid layout persists and the public `GET /lessons/{id}` shows the new order with `row`; 422 for missing/duplicate/unknown id; 401/403 for non-teacher; new block appended as its own row; delete compacts rows and order; legacy blocks report `row == position`
- [x] T016 [P] [US1] Create `front-end/src/components/admin/lessons/BlockDropZone.tsx`: a `useDroppable` wrapper that renders a thin full-width zone ("own row at this index") visible only while a drag is active, highlighted when hovered
- [x] T017 [US1] Refactor `front-end/src/components/admin/lessons/PageContentEditor.tsx` to render `groupIntoRows(blocks)` (each row a grid of its blocks, equal columns), wrapped in `DndContext` with `PointerSensor` (`activationConstraint: { distance: 6 }`), `pointerWithin` collision detection and a `DragOverlay`; add a grip handle (`useDraggable`) to each block header; render `BlockDropZone`s above, between and below rows
- [x] T018 [US1] In `PageContentEditor.tsx` implement `applyLayout(newRows)`: set state optimistically, call `saveLayout`, replace state with the response; on error `load()` and show the layout error; while in flight call `onDirtyChange(true)` (then `false`), disable the sensors and the move buttons; drop onto a between-rows zone calls `moveToNewRow`; Escape/drop-outside leaves rows unchanged
- [x] T019 [US1] In `PageContentEditor.tsx` disable dragging and the move buttons while a block editor is open (`busy`), and replace the old `move()`/`reorderBlocks` ↑/↓ logic with `moveUp`/`moveDown` from `lib/pageLayout.ts` going through `applyLayout`

**Checkpoint**: US1 works alone — blocks can be dragged and moved with ↑/↓ in single-block rows, saved on drop, visible to visitors in the new order.

---

## Phase 4: User Story 2 — Teacher places elements side by side (Priority: P1)

**Goal**: drop a block beside another to share a row (max 3, equal widths); drag/move it back out to its own row.

**Independent Test**: drag an image onto the right half of a text block → one row of two equal columns, persisted after reload; drag it back between rows → the row splits with no gap.

- [x] T020 [US2] Extend `BlockDropZone.tsx` with a "beside" variant: left and right half overlays on every non-dragged block shown only during a drag, omitted when the target row already holds 3 blocks (unless the dragged block is already in it); the active half shows a highlighted edge
- [x] T021 [US2] In `PageContentEditor.tsx` handle beside drops via `moveBeside` and show the "Máximo 3 por fila" hint while dragging over a full row; keep rows of one block rendering as a normal full-width row, and an emptied row disappearing (rows are rebuilt by `lib/pageLayout.ts`)
- [x] T022 [US2] In `PageContentEditor.tsx` add the non-drag controls per block with i18n labels and `aria-label`s: ← / → (shown in rows of 2–3), join previous / next row (shown when that row has < 3 blocks), separate (shown in rows of 2–3), all via `applyLayout` and the pure functions from T013 (FR-002, SC-006) — "separate" is covered by ↑/↓ in shared rows (see T013)
- [x] T023 [P] [US2] Add integration cases to `PageBlockLayoutIntegrationTest.java`: a layout with rows of 2 and 3 persists and is returned with matching `row` values; a row of 4 is rejected with 422; deleting one block of a two-block row leaves a single-block row and contiguous rows

**Checkpoint**: US1 + US2 — the teacher can build image-beside-text layouts by dragging or with buttons.

---

## Phase 5: User Story 3 — Visitors see the arrangement on any screen (Priority: P2)

**Goal**: public lesson page shows rows side by side on wide screens and one column on phones; unarranged pages unchanged.

**Independent Test**: a page with an image and a text block in one row shows two columns on desktop and a single stacked column at 360 px with no horizontal scroll.

- [x] T024 [US3] Update `front-end/src/components/lessons/BlockRenderer.tsx` to render `groupIntoRows(blocks)`: each row is `grid grid-cols-1 gap-6 sm:grid-cols-N items-start` (static class map for N = 1…3, cells `min-w-0`), reading order = array order; the outer `mt-6 border-t pt-6` container and the pages-without-blocks `null` behaviour stay unchanged
- [x] T025 [P] [US3] Check `front-end/src/components/lessons/ImageBlockView.tsx`, `ButtonBlockView.tsx` and `RichTextDocument.tsx` inside a narrow cell: image stays within its cell keeping proportions, button label wraps/stays visible and centered, text re-wraps; adjust classes only if something overflows (FR-009)
- [x] T026 [US3] Use the same row rendering in the builder preview so the builder grid matches the public page (share the class map from `BlockRenderer.tsx` rather than duplicating it)

**Checkpoint**: all stories complete; legacy pages render as before.

---

## Phase 6: Polish & Cross-Cutting

- [x] T027 [P] Update `CLAUDE.md`: extend **Page content blocks** with the row model (`row_index`, invariants, ≤ 3 per row, `PUT …/blocks/layout` replaces `…/blocks/order`, `row` in responses, `PageLayout`/`lib/pageLayout.ts` constants must stay identical, save-on-drop) and add a line to the `/lecciones/{id}` and `/panel` page rows
- [x] T028 Run `./gradlew test --tests "*PageLayoutTest"` and `./gradlew build` in `back-end/`; run `npm run lint`, `npm run format` and `npm run build` in `front-end/`; fix findings
- [x] T029 Execute every step of [quickstart.md](quickstart.md) in a running browser (builder at `/panel/paginas/{pageId}`, public page at desktop width and 360 px), including the failed-save and Escape/short-drag cases, and capture a screenshot of a two-column row on desktop and its stacked form on a phone width

---

## Dependencies & Execution Order

- **Phase 1** → **Phase 2** → user stories. Phase 2 blocks everything.
- Within Phase 2: T002 → T005/T006 → T008 → T010; T003/T004, T012, T013, T014 are independent of the Java chain; T007 before T008/T009/T010; T011 after T010.
- **US1 (Phase 3)** needs Phase 2. **US2 (Phase 4)** needs US1 (shares `PageContentEditor`/`BlockDropZone`). **US3 (Phase 5)** needs only Phase 2 (`row` in the public JSON, `groupIntoRows`) and can run in parallel with US1/US2 by a second developer.
- Tasks touching `PageContentEditor.tsx` (T017–T019, T021–T022) are sequential.

## Parallel Opportunities

- Phase 2: T003, T004 | T009 | T012, T013, T014 can run together once T002–T008 for the Java chain are underway.
- Phase 3: T015 and T016 in parallel.
- Phase 5 (T024–T026) in parallel with Phases 3–4.
- Polish: T027 with T029.

## Implementation Strategy

- **MVP = Phase 2 + US1**: drag/move blocks in the single column, saved on drop. Shippable on its own; the data model already carries rows.
- **Increment 2 = US2** (side-by-side) and **Increment 3 = US3** (public rows). Ship US2 and US3 together: publishing side-by-side rows in the builder before visitors can see them as rows would show visitors a stacked order different from the teacher's intent.
- Resizing (width/height) is out of scope; it is the follow-up feature.
