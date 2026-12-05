# Implementation Plan: Lesson Page Text Inputs

**Branch**: `067-lesson-text-inputs` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/067-lesson-text-inputs/spec.md`

## Summary

Add a **`TEXT_INPUT` block type** to the ordered, row-arranged block stack of specs 062–065. A text input block stores only `{label}` (optional, plain text, ≤ 100) in the existing `content` JSONB column — no new table, no new column. The teacher adds one from the page builder (created at once with an empty label, then opened in an inline editor with a live preview), edits the label, arranges/moves/deletes it like any other block. Visitors see a labelled single-line box on `/lecciones/{id}` they can type into; the typed text lives only in the component's local state (capped at 2,000 characters) and is never sent, stored or checked.

Approach (mirrors spec 064 buttons):

- **Migration `V43__lesson_page_text_input_blocks.sql`**: only widens `lesson_page_blocks_type_check` to `('TEXT','IMAGE','BUTTON','TEXT_INPUT')`. The V40 `image_id` check already keeps `image_id` NULL for non-IMAGE blocks; `type` is `VARCHAR(20)`, so `TEXT_INPUT` fits.
- **Safe by construction**: pure helper `TextInputContent.normalize` rebuilds the content from a whitelist — control-free, trimmed plain-text label, 0–100 chars; over-long → 422. Rendered as a React text child, never HTML.
- **No API surface change**: existing block endpoints (create/update/layout/delete) take `type` + `content`; `TEXT_INPUT` is a new accepted `type`. The public `GET /api/v1/lessons/{id}` passes non-IMAGE content through (`PageBlock.viewContent`), so the read path needs no code change. New blocks append as their own row (existing behavior).
- **Visitor input is purely client-side**: `TextInputBlockView` renders `<label>` + `<input type="text" maxLength=2000>` with local `useState`; no `<form>`, so Enter submits nothing; native single-line inputs flatten pasted line breaks. Accessible name: the label via `htmlFor`/`useId`, else a generic `aria-label` ("Respuesta"). Shared by the public page and the builder preview. Never `dangerouslySetInnerHTML`.
- **Front-end**: `TextInputBlockView`, `TextInputBlockEditor` (label field + live preview), `TEXT_INPUT` branches in `BlockRenderer` and `PageContentEditor`, an **Añadir cuadro de texto** action, create/update calls and types in `lib/pageBlocks.ts`, i18n strings (es/en/ro). No new dependency.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI (`Input`), react-i18next. **No new dependency.**

**Storage**: PostgreSQL 18 — `V43__lesson_page_text_input_blocks.sql` (constraint widening only)

**Testing**: pure unit test `TextInputContentTest` (runs locally, no DB); `TextInputBlockIntegrationTest` (CI against Postgres, skipped locally) covering create/edit/validation/limit/layout/delete/public view/auth; manual browser verification of builder and public page (constitution workflow rule)

**Target Platform**: Web (SSR front-end + REST API)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: Nothing beyond other blocks: tens of bytes of JSON per block, no extra request, no extra asset; typing is local state only.

**Constraints**: label optional ≤ 100 plain-text (FR-002); single-line only (clarification); typed text max 2,000, never persisted/sent (FR-007, FR-009); shared 30-block page limit (FR-005); teacher-only writes, public reads (FR-008); invalid input refused (FR-010); pages without inputs unchanged (FR-011); accessible name (FR-012); fits in 1–3 column rows without horizontal scroll.

**Scale/Scope**: One teacher; ≤ 30 blocks per page.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — still passing.*

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. No new table/column/endpoint/dependency; one widened constraint, one new `type` value, one tiny normalizer. No placeholder, required flag, answer storage or multi-line variant (all out of scope). |
| II. Component-Driven UI | Pass. New named components (`TextInputBlockView`, `TextInputBlockEditor`) on Shadcn `Input`/`Label`; preview reuses the public view. |
| III. Evolution-Ready Architecture | Pass. API calls live in `lib/pageBlocks.ts`; the block `type` discriminator and JSONB `content` are the extension seam — later activities can add fields (expected answer, id) to `content` without a schema change, and the view can be given a value/onChange without restructuring. |
| Development Workflow | Builder and public page will be verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/067-lesson-text-inputs/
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
├── src/main/resources/db/migration/V43__lesson_page_text_input_blocks.sql   (new)
├── src/main/java/com/kuky/backend/lessons/service/
│   ├── TextInputContent.java                 (new: pure whitelist normalizer)
│   └── PageBlockService.java                 (+ TYPE_TEXT_INPUT; normalizeContent branch)
└── src/test/java/com/kuky/backend/lessons/
    ├── TextInputContentTest.java             (new, pure unit)
    └── TextInputBlockIntegrationTest.java    (new)

front-end/src/
├── lib/pageBlocks.ts                         (+ TextInputBlock types, label max/answer max constants, create/update calls)
├── components/lessons/BlockRenderer.tsx      (+ TEXT_INPUT → TextInputBlockView)
├── components/lessons/TextInputBlockView.tsx (new, public + preview)
├── components/admin/lessons/TextInputBlockEditor.tsx (new)
├── components/admin/lessons/PageContentEditor.tsx    (+ "Add text box", TEXT_INPUT rows, edit)
└── i18n/locales/{es,en,ro}.ts                (new strings)
```

**Structure Decision**: Everything stays in the existing `lessons` package and component folders; text inputs share the block lifecycle (locking, limit, ordering, rows, cascade delete) already in `PageBlockService`, so no new controller, repository, DTO or exception.

## Complexity Tracking

*(empty — no constitution violations to justify)*
