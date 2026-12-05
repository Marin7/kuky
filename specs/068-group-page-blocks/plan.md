# Implementation Plan: Group Blocks on a Lesson Page

**Branch**: `068-group-page-blocks` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/068-group-page-blocks/spec.md`

## Summary

Add a **`GROUP` block type** to the ordered, row-arranged block stack of specs 062–067. A group is a top-level block that holds 0–10 **child blocks** (`TEXT`, `IMAGE`, `BUTTON`, `TEXT_INPUT`), stacked vertically inside a visible frame. Children stay rows of the same table `lesson_page_blocks`, pointing at their group through a new nullable self-reference `parent_block_id` — so every existing per-type validator, edit/delete endpoint, image reference and page-lock rule keeps working unchanged for grouped elements.

Approach:

- **Migration `V44__lesson_page_block_groups.sql`**: widen `type` check with `'GROUP'`; add `parent_block_id UUID REFERENCES lesson_page_blocks(id) ON DELETE CASCADE`; `CHECK (type <> 'GROUP' OR parent_block_id IS NULL)` (no nesting); index on `parent_block_id`. No backfill: every existing block has `parent_block_id = NULL`, so existing pages are unchanged.
- **Numbering**: top-level blocks keep their contiguous `display_order` 0..n-1 and `row_index` (rows of 1–3) among **top-level blocks only**. Children use their own `display_order` 0..k-1 **within the group** and `row_index = 0` (ignored). All queries that compute positions/limits filter on `parent_block_id IS NULL` or `= :group` explicitly.
- **GROUP content**: `{}` (no fields). `GroupContent` is not needed; `normalizeContent` accepts `GROUP` and stores `{}`.
- **One atomic arrangement call**: `PUT /api/v1/admin/lesson-pages/{id}/blocks/layout` is extended to `{rows:[[id…]…], groups:{groupId:[[childId…]…]}}` — the page's complete arrangement. Every block appears exactly once, either in `rows` (top-level) or in exactly one group's list. Pure `PageLayout.validate` gains the rules: rows only 1–3; group ids must be `GROUP` blocks in `rows`; a group holds ≤ 4 ids; no `GROUP` inside a group. This single endpoint serves drag-and-drop *and* the buttons for move-into-group / out / between groups / reorder-inside, keeping every change one optimistic, revertible save (FR-012).
- **Create into a group**: `POST …/blocks` takes an optional `parentId`; the block is appended last in that group (409 `GROUP_FULL` at 10; 422 if the parent is not a group; a `GROUP` cannot take a `parentId`). Without `parentId` behavior is unchanged.
- **Delete / ungroup**: `DELETE /lesson-page-blocks/{id}` on a group cascades to its children (FK) and compacts top-level; on a child it compacts the group's numbering. New `POST /lesson-page-blocks/{id}/ungroup` (GROUP only): children become top-level, each its own row, in order, at the group's position; the group row is deleted; positions/rows re-compacted. Needs no limit check (net block count drops by one).
- **Limit**: the 100-block page limit counts **all** rows of the page (groups + children). `countByPage` is unchanged.
- **Read shape**: both public and admin responses list **top-level blocks only**; a `GROUP` block carries `children: [...]` (same block shape, no `row`). Non-group blocks carry no `children`. Public `GET /api/v1/lessons/{id}` nests children, so navigation stays client-side. Image `viewContent()` works for children as-is.
- **Front-end**: `GroupBlockView` (framed rows of 1–2, renders nothing when empty on the public page; shared with the builder preview); `BlockView` gains `GROUP`; `PageContentEditor` shows a group as a framed card with a "Grupo · n/4" header and its children as compact block cards (edit/delete/move buttons per child), per-group **Añadir** menu (text/image/button/text box), a **Desagrupar** and **Eliminar** (with count in the confirmation) action, and dnd-kit drop zones inside the group (extends `BlockDropZone`). Pure layout functions in `lib/pageLayout.ts` are extended (layout becomes `{rows, groups}`) with `moveIntoGroup`, `moveOutOfGroup` (new row at a chosen index, default right after the group), reorder within group, plus move-up/down buttons inside a group; the existing row functions are untouched and operate on `rows`. Dragging is disabled while an editor is open, as today. i18n strings es/en/ro. No new dependency.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI, `@dnd-kit/core`, react-i18next. **No new dependency.**

**Storage**: PostgreSQL 18 — `V44__lesson_page_block_groups.sql` (one nullable column, one constraint, one widened check, one index)

**Testing**: pure unit tests for the extended `PageLayout.validate` (`PageLayoutTest`) and the front-end pure layout functions (run locally, no DB); `GroupBlockIntegrationTest` (CI against Postgres, skipped locally): create group, add child, 4-limit, no nesting, layout with groups, ungroup, cascade delete, shared 100 limit, public nested view, auth; manual browser verification of builder and public page (constitution workflow rule).

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: Nothing beyond existing blocks: ≤ 100 blocks per page; the public lesson query stays one query per lesson (children come in the same `findByLesson`, assembled in memory).

**Constraints**: group ≤ 10 children in rows of ≤ 2 (FR-002); allowed children TEXT/IMAGE/BUTTON/TEXT_INPUT, no nesting (FR-003); shared 100 limit (FR-010); teacher-only writes (FR-011); atomic, revertible arrangement saves (FR-012); vertical stack, visible frame, empty group invisible to visitors (FR-013/014/016); existing pages unchanged (FR-015); concurrent edits safe via the page-row lock.

**Scale/Scope**: One teacher; ≤ 100 blocks per page.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, endpoint family or dependency: one self-FK column and one block type; children reuse every existing validator and endpoint. The only new endpoint is `ungroup`; the layout endpoint is extended rather than duplicated. No inner rows, group title/style, nesting or per-group limits (all out of scope). |
| II. Component-Driven UI | Pass. New named components (`GroupBlockView`, `GroupBlockCard`) on Shadcn primitives; preview reuses the public view. |
| III. Evolution-Ready Architecture | Pass. API calls stay in `lib/pageBlocks.ts`; pure layout logic stays in `lib/pageLayout.ts`; `GROUP.content` is a JSONB seam for later title/style without a schema change. |
| Development Workflow | Builder and public page will be verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/068-group-page-blocks/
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
├── src/main/resources/db/migration/V44__lesson_page_block_groups.sql      (new)
├── src/main/java/com/kuky/backend/lessons/
│   ├── model/PageBlock.java                  (+ parentBlockId)
│   ├── repository/PageBlockRepository.java   (parent-aware queries; insert w/ parent; ungroup helpers)
│   ├── service/PageBlockService.java         (+ TYPE_GROUP, create w/ parent, ungroup, layout w/ groups, compaction per scope)
│   ├── service/PageLayout.java               (validate rows + groups)
│   ├── service/LessonPageService.java        (nest children in the public view)
│   ├── controller/PageBlockAdminController.java (+ ungroup)
│   ├── dto/{CreatePageBlockRequest,PageLayoutRequest,PageBlockResponse,PageBlockAdminResponse}.java (additive fields)
│   └── exception/GroupFullException.java     (new → 409 GROUP_FULL, mapped in GlobalExceptionHandler)
└── src/test/java/com/kuky/backend/lessons/
    ├── PageLayoutTest.java                   (extended/new, pure unit)
    └── GroupBlockIntegrationTest.java        (new)

front-end/src/
├── lib/pageBlocks.ts                         (+ GroupBlock types, GROUP_MAX_CHILDREN, create parentId, ungroup, layout with groups)
├── lib/pageLayout.ts                         (+ group-aware pure moves; GROUP_MAX_CHILDREN)
├── components/lessons/GroupBlockView.tsx     (new, public + preview)
├── components/lessons/BlockRenderer.tsx      (+ GROUP → GroupBlockView)
├── components/admin/lessons/GroupBlockCard.tsx (new: framed card, header, children, actions)
├── components/admin/lessons/PageContentEditor.tsx (+ "Add group", child actions, dnd into groups)
├── components/admin/lessons/BlockDropZone.tsx (+ in-group drop zone)
└── i18n/locales/{es,en,ro}.ts                (new strings)
```

**Structure Decision**: Everything stays in the existing `lessons` package and component folders; children share the block lifecycle already in `PageBlockService` (page lock, limit, per-type normalization, image FK), so no new table, controller or repository.

## Complexity Tracking

*(empty — no constitution violations to justify)*
