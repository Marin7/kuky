# Implementation Plan: Arrange Page Elements (Drag-and-Drop and Side-by-Side)

**Branch**: `065-arrange-page-blocks` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/065-arrange-page-blocks/spec.md`

## Summary

Turn a lesson page's single vertical stack of blocks (specs 062–064) into **rows of 1–3 blocks**. The teacher drags any block to a new position or beside another block in the page builder; every drop is saved immediately; visitors see the same rows, which collapse to one column on phones. Resizing is a separate, later feature — in a row, blocks share the width equally.

Approach:

- **Data**: one new column `lesson_page_blocks.row_index` (migration `V42`), backfilled to `display_order` so every existing block is its own row and **existing pages render exactly as before**. `display_order` stays the contiguous reading order (row-major); `row_index` is the contiguous row number. No new table.
- **API**: the existing "reorder by full id list" endpoint is replaced by `PUT /api/v1/admin/lesson-pages/{pageId}/blocks/layout` taking the page's complete layout as a list of rows (`{rows:[[id…],…]}`). Validation (every block exactly once, 1–3 per row, no empty row) lives in a pure helper `PageLayout` (unit-tested locally). Blocks gain a 1-based `row` field in both the admin and the public JSON. Creating a block appends it as its own row; deleting compacts rows and order.
- **Front-end builder**: `PageContentEditor` renders rows; **`@dnd-kit/core`** (already a declared dependency, currently unused — no new dependency) provides drag with drop zones between rows ("own row") and on the left/right half of each block ("beside"). A pure module `lib/pageLayout.ts` computes the new layout for every action, shared by drag-and-drop and the **non-drag move buttons** (FR-002). Drops are optimistic, saved at once; on failure the list is reloaded and an error shown. While a save is in flight the leave-page guard is raised and further drags are ignored.
- **Public page**: `BlockRenderer` groups blocks by `row` and renders each row as a CSS grid — one column below the `sm` breakpoint, `N` equal columns from `sm` up. The same grouping is used by the builder.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI, react-i18next, `@dnd-kit/core` (already in `package.json`, first use in this feature). **No new dependency added.**

**Storage**: PostgreSQL 18 — `V42__lesson_page_block_rows.sql` (one column + check, backfilled)

**Testing**: pure unit test `PageLayoutTest` (runs locally, no DB); `PageBlockLayoutIntegrationTest` + updated `PageBlockIntegrationTest` reorder cases (CI against Postgres, skipped locally per CLAUDE.md); front-end has no test runner, so the pure layout functions are exercised through the manual browser flow in [quickstart.md](quickstart.md) plus `npm run lint` / `npm run build` type-checks; browser verification is required by the constitution workflow.

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: A layout save is one request that rewrites ≤ 30 rows of a page under the page lock; the drop must feel instant (optimistic update, no spinner needed).

**Constraints**: ≤ 3 blocks per row (FR-005); ≤ 30 blocks per page unchanged; teacher-only writes, public reads (FR-011); equal width within a row, no overlap, no free positioning (FR-004); one column below 640 px, no horizontal scroll (FR-008); legacy pages unchanged (FR-007); save-on-drop with revert on failure (FR-006/FR-015).

**Scale/Scope**: One teacher; ≤ 30 blocks and therefore ≤ 30 rows per page.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One column, one endpoint (replacing the old one — no dead code), one pure validator. Layout is rows × ≤3 equal columns; free positioning, per-row weights and resizing were explicitly rejected/deferred. Reuses the already-declared `@dnd-kit/core` instead of hand-rolling pointer drag. |
| II. Component-Driven UI | Pass. New named components (`BlockRow`, `DropZone`, `SortableBlock` wrapper) built from React + Tailwind; no raw DOM manipulation (dnd-kit is React-hook based). |
| III. Evolution-Ready Architecture | Pass. API calls and layout rules live in `lib/pageBlocks.ts` and `lib/pageLayout.ts`, never inline in components. The row model leaves room for the resize follow-up (per-block share of a row) without another schema change to the grouping. |
| Development Workflow | Builder drag-and-drop and the public page (desktop + 360 px) will be verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/065-arrange-page-blocks/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # created by /speckit-tasks
```

### Source Code (repository root)

```text
back-end/
├── src/main/resources/db/migration/V42__lesson_page_block_rows.sql   (new)
├── src/main/java/com/kuky/backend/lessons/
│   ├── model/PageBlock.java                  (+ rowIndex)
│   ├── repository/PageBlockRepository.java   (+ row_index in mapper/insert; setLayout; nextRowIndex; compact by rows)
│   ├── service/PageLayout.java               (new: pure validation of a rows list)
│   ├── service/PageBlockService.java         (reorder → applyLayout; delete compacts rows; toAdmin + row)
│   ├── service/LessonPageService.java        (public PageBlockResponse + row)
│   ├── controller/PageBlockAdminController.java  (PUT …/blocks/order → PUT …/blocks/layout)
│   └── dto/ReorderPageBlocksRequest.java → PageLayoutRequest.java (rows), PageBlock(Admin)Response (+ row)
└── src/test/java/com/kuky/backend/lessons/
    ├── PageLayoutTest.java                   (new, pure unit)
    ├── PageBlockLayoutIntegrationTest.java   (new)
    └── PageBlockIntegrationTest.java         (reorder cases move to /layout)

front-end/src/
├── lib/pageBlocks.ts                         (+ row on blocks, groupIntoRows, saveLayout; reorderBlocks removed)
├── lib/pageLayout.ts                         (new: pure layout operations, MAX_PER_ROW)
├── components/lessons/BlockRenderer.tsx      (rows grid, 1 col < sm)
├── components/admin/lessons/PageContentEditor.tsx   (rows + DndContext + move controls)
├── components/admin/lessons/BlockDropZone.tsx       (new: between-rows / beside zones)
└── i18n/locales/{es,en,ro}.ts                (new strings)
```

**Structure Decision**: Everything stays in the existing `lessons` package and lessons component folders. Layout is a property of the existing block rows, so no new controller, repository, or exception class is needed (invalid layouts are `IllegalArgumentException` → 422 like the old reorder).

## Complexity Tracking

*(empty — no constitution violations to justify)*
