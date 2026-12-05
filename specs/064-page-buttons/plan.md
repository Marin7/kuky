# Implementation Plan: Lesson Page Buttons

**Branch**: `064-page-buttons` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/064-page-buttons/spec.md`

## Summary

Add a **`BUTTON` block type** to the ordered content-block stack of specs 062/063. A button block stores only `{label, color, size}` in the existing `content` JSONB column — no new table, no new column. The teacher adds a button from the page builder (it is created at once with defaults, then opened in an inline editor with a live preview), edits label/color/size, reorders and deletes it like any other block. Visitors see it on `/lecciones/{id}` as a centered, solid, normal-looking button that does nothing when clicked.

Approach:

- **Migration `V41__lesson_page_button_blocks.sql`**: only widens `lesson_page_blocks_type_check` to `('TEXT','IMAGE','BUTTON')`. The `image_id` check from V40 (`(type='IMAGE') = (image_id IS NOT NULL)`) already forces `image_id` to stay `NULL` for buttons.
- **Safe by construction**: a pure helper `ButtonContent.normalize` (mirrors `RichTextDocument`) rebuilds content from a whitelist — trimmed, control-free plain-text label (1–40), `color` ∈ fixed palette ids, `size` ∈ `SMALL|MEDIUM|LARGE`; anything else is a 422. Only the normalized result is stored or returned. The label is rendered as a React text child, never as HTML.
- **No API surface change**: the existing block endpoints already take `type` + `content`; `BUTTON` is a new accepted `type`. The public `GET /api/v1/lessons/{id}` returns the content as stored (`PageBlock.viewContent` already passes non-IMAGE content through), so the public read path needs no code change.
- **Palette lives in the front-end only** as ids → fixed Tailwind class strings (background + readable foreground), validated server-side against the same id list. A stored value outside the list renders with the default look (spec edge case) instead of failing.
- **Front-end**: `ButtonBlockView` (one component shared by the public page and the builder preview, so the preview is exactly what visitors see), `ButtonBlockEditor` (label input, color swatches, size selector), a `BUTTON` branch in `BlockRenderer` and `PageContentEditor`, an **Añadir botón** action, i18n strings. No new dependency.
- **Inert by design**: rendered as `<button type="button">` with no handler — keyboard-focusable like a normal button, not disabled-looking (spec Q4).

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI, react-i18next. **No new dependency.**

**Storage**: PostgreSQL 18 — `V41__lesson_page_button_blocks.sql` (constraint widening only)

**Testing**: pure unit test `ButtonContentTest` (runs locally, no DB); `ButtonBlockIntegrationTest` (CI against Postgres, skipped locally per CLAUDE.md) covering create/edit/validation/limit/reorder/delete/public view/auth; manual browser verification of the builder and the public page (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: Nothing beyond what text blocks cost: a few dozen bytes of JSON per button, no extra request, no extra asset.

**Constraints**: label 1–40 visible characters, plain text (FR-003); palette of 6 preset colors (FR-004); 3 sizes, default medium (FR-005); always centered, solid, enabled-looking (FR-005a/b, FR-010); shared 30-block page limit (FR-008); teacher-only writes, public reads (FR-011); invalid input refused, existing data unchanged (FR-012); pages without buttons unchanged (FR-013).

**Scale/Scope**: One teacher; up to 30 blocks per page, so at most 30 buttons per page.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table, column, endpoint, or dependency; one widened constraint, one new `type` value, one small whitelist helper. No free color picker, no link/action model, no style variants (all rejected in spec). |
| II. Component-Driven UI | Pass. New named components (`ButtonBlockView`, `ButtonBlockEditor`) built from Shadcn primitives; the preview reuses the public view component. |
| III. Evolution-Ready Architecture | Pass. API calls and block types live in `front-end/src/lib/pageBlocks.ts`; the block `type` discriminator is the extension seam. Adding a link/action later means adding a field to `content` (and a destination to `ButtonContent`) without a schema change. |
| Development Workflow | Builder and public page will be verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/064-page-buttons/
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
├── src/main/resources/db/migration/V41__lesson_page_button_blocks.sql   (new)
├── src/main/java/com/kuky/backend/lessons/service/
│   ├── ButtonContent.java                    (new: pure whitelist normalizer + palette/size ids)
│   └── PageBlockService.java                 (+ TYPE_BUTTON; normalizeContent branch; reject imageId)
└── src/test/java/com/kuky/backend/lessons/
    ├── ButtonContentTest.java                (new, pure unit)
    └── ButtonBlockIntegrationTest.java       (new)

front-end/src/
├── lib/pageBlocks.ts                         (+ ButtonBlock types, palette/size constants, create/update calls)
├── components/lessons/BlockRenderer.tsx      (+ BUTTON → ButtonBlockView)
├── components/lessons/ButtonBlockView.tsx    (new, public + preview)
├── components/admin/lessons/ButtonBlockEditor.tsx   (new)
├── components/admin/lessons/PageContentEditor.tsx   (+ "Add button", BUTTON rows, edit)
└── i18n/locales/{es,en,ro}.ts                (new strings)
```

**Structure Decision**: Everything stays in the existing `lessons` package and the existing lessons components folders; buttons share the block lifecycle (locking, limit, ordering, cascade delete) already implemented in `PageBlockService`, so no new controller, repository, DTO, or exception is needed.

## Complexity Tracking

*(empty — no constitution violations to justify)*
