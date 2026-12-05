# Implementation Plan: Drag-and-Drop Activity

**Branch**: `072-drag-drop-activity` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

Add a **`DRAG_DROP` block type** to lesson pages: a top-level, childless activity whose content reuses the homework drag-and-drop shape, `{prompt, bank:[{id,label}], blanks:[{correctBankIds}], explanation}`. The teacher adds it with **Añadir actividad de arrastrar** in the page builder, writes text containing `___` blanks, builds the chip bank, ticks the accepted chip(s) per blank and may add an explanation. Visitors receive only `{prompt, bank, bankReusable}` for a playable block (every blank has ≥ 1 accepted chip). They drag chips into blanks (pointer/touch drag, keyboard drag, or select-chip-then-blank), and **Comprobar** (disabled until every blank is filled) posts the arrangement to the existing public `POST /lesson-page-blocks/{id}/check`, which now also accepts `{placements: [chipId…]}`. Nothing is stored. No reveal endpoint.

Closest siblings: FILL_ANSWER (070) and TRUE_FALSE (071) for block plumbing and the secrets choke point; homework `DRAG_DROP` (034/042) for the data shape, blank syntax and any-of-per-blank grading.

## Technical Context

Java 21 / Spring Boot 3.5 / NamedParameterJdbcTemplate / Flyway; React 19 / TanStack / Tailwind 4 / Shadcn / react-i18next (es/en/ro). **No new dependency**: `@dnd-kit/core` is already installed (page-builder reordering) and also drives the visitor drag. PostgreSQL 18: `V49` only (widen the type and no-nesting constraints; no data conversion). V48 is TRUE_FALSE (spec 071, same working tree), so this feature builds on it.

**Reused, not copied**: `BlankPassageParser.countBlanks` (back-end) and `lib/blankTokens.ts` (front-end) — the exact `___` rule; `DragDropStructureSupport.resolve/isBankReusable` for reading `blanks[].correctBankIds`.

**Testing**: pure unit tests `DragDropContentTest` (normalize, limits, playable, matches, reusable) plus `DRAG_DROP` cases in `PageBlockPublicContentTest` / `PageLayoutTest` (run locally); `DragDropBlockIntegrationTest` (CI only, like the other block integration tests); front-end `npm run lint`, type-check, and manual browser verification (mouse drag, touch emulation, keyboard-only).

**Constraints**: accepted chips and explanation never in the public lesson response (FR-009); only playable blocks delivered/checkable (FR-003); top level only (FR-001); shared 100-block page limit (FR-005); teacher-only writes (FR-012); existing pages, block types and homework drag-and-drop unchanged (FR-013); labels in the visitor's site language (FR-015).

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One block type, no table/column, no stored attempts, no new dependency, no reveal endpoint; content shape and blank syntax reused from homework. |
| II. Component-Driven UI | Pass. `DragDropBlockView` (public + builder preview), `DragDropBlockCard`, `DragDropActivityEditor` are named components. |
| III. Evolution-Ready Architecture | Pass. API calls live in `lib/pageBlocks.ts`; `check` is the seam for recording attempts later; `PageBlock.publicContent()` stays the single choke point for secrets. |
| Workflow | Public page and builder verified in a browser before done. |

Re-check after design: unchanged, no violations.

## Project Structure

```text
back-end/
├── src/main/resources/db/migration/V49__lesson_page_drag_drop_blocks.sql   (new)
├── src/main/java/com/kuky/backend/lessons/
│   ├── model/PageBlock.java                  (publicContent(): DRAG_DROP → {prompt, bank, bankReusable})
│   ├── service/DragDropContent.java          (new: normalizer, matches(placements), isPlayable, bankReusable, explanation)
│   ├── service/PageBlockService.java         (create/update rules, top-level only, check dispatch)
│   ├── service/PageLayout.java               (DRAG_DROP may not be grouped — as the other activities)
│   ├── service/LessonPageService.java        (public view hides non-playable DRAG_DROP)
│   └── dto/CheckAnswerRequest.java           (+ List<String> placements)
└── src/test/java/com/kuky/backend/lessons/   (DragDropContentTest, PageBlockPublicContentTest,
                                               PageLayoutTest, DragDropBlockIntegrationTest)
front-end/src/
├── lib/pageBlocks.ts                  (types, DRAG_DROP_* limits, create/update/check calls, dragDropActions)
├── components/lessons/DragDropBlockView.tsx, BlockRenderer.tsx
├── components/admin/lessons/DragDropBlockCard.tsx, DragDropActivityEditor.tsx, PageContentEditor.tsx
│                                      (add button, noGroup, delete dialog, render)
└── i18n/locales/{es,en,ro}.ts         (builder + visitor strings; Comprobar/right/wrong reuse the other activities' keys)
```

**Structure Decision**: web app (existing `back-end/` + `front-end/`); slots into the `lessons` package and the page builder beside ACTIVITY, FILL_ANSWER and TRUE_FALSE. `SecurityConfig` needs no change (`…/check` is already `permitAll`).

## Risks

- **Leak via a missed path**: unlike the other activities the public content is not just `{prompt}` — it carries `bank` (ids + labels, needed to play). The whitelist in `publicContent()` must therefore build the node explicitly (never copy `content` and delete fields), and `blanks`/`explanation` must stay out. Covered by `PageBlockPublicContentTest` and the integration test; grep `viewContent()` call sites on non-admin paths.
- **`bankReusable` is derivable information**: it reveals that some chip serves several blanks (homework already exposes it). Accepted.
- **Touch dragging inside a scrolling page**: drag on a chip must not scroll the page; handled with dnd-kit `PointerSensor` activation constraints and `touch-action: none` on chips only; the select-then-tap path is the guaranteed fallback.
- **Block-type lists scattered**: `DRAG_DROP` must be added everywhere ACTIVITY/FILL_ANSWER/TRUE_FALSE appear (constraints, `PageLayout`, `noGroup`, delete dialog, renderer). Covered by layout tests and manual check.
- **Stale chip ids** after a teacher edit while a visitor has the page open: unknown id ⇒ wrong, never an error.

## Complexity Tracking

*(empty — no constitution violations to justify)*
