# Implementation Plan: True/False Activity

**Branch**: `071-true-false-activity` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

Add a **`TRUE_FALSE` block type**: a top-level, childless activity with content `{prompt, correct, explanation}` (`correct` is `true`, `false` or `null` while a draft). The teacher adds it with **Añadir actividad verdadero/falso** in the page builder, writes the statement, marks it true or false and adds an optional explanation. Visitors receive only `{prompt}` for a playable block (`correct` set) and see two buttons, labelled with the existing homework true/false i18n strings in their site language. A choice is checked by the existing public `POST /lesson-page-blocks/{id}/check`, which now also accepts `{choice: true|false}`. Nothing is stored. No reveal endpoint (two options make it pointless).

This is a close sibling of the fill-in activity (spec 070): same block plumbing, same single public choke point for secrets, same builder pattern.

## Technical Context

Java 21 / Spring Boot 3.5 / NamedParameterJdbcTemplate / Flyway; React 19 / TanStack / Tailwind 4 / Shadcn / react-i18next (es/en/ro). **No new dependency.** PostgreSQL 18: `V48` only (widen the type and no-nesting constraints; no data conversion).

**Testing**: pure unit tests `TrueFalseContentTest` (normalize, matches, playable, limits) plus `TRUE_FALSE` cases in `PageBlockPublicContentTest` / `PageLayoutTest` (run locally); `TrueFalseBlockIntegrationTest` (CI only, like the other block integration tests); front-end `npm run lint`, type-check, manual browser verification.

**Constraints**: correct value/explanation never in the public lesson response (FR-008); only playable blocks delivered and checkable (FR-003); top level only, never in a group or activity (FR-001); shared 100-block page limit (FR-005); teacher-only writes (FR-011); existing pages and block types and homework true/false unchanged (FR-012); labels/result messages in the visitor's site language (FR-014).

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One new block type, no table/column, no stored attempts, no dependency, no reveal endpoint. Reuses `PageBlock.publicContent()`, the check endpoint/controller, row layout and builder card pattern from spec 070. |
| II. Component-Driven UI | Pass. `TrueFalseBlockView` (public + builder preview), `TrueFalseBlockCard`, `TrueFalseEditor` are named components. |
| III. Evolution-Ready Architecture | Pass. API calls live in `lib/pageBlocks.ts`; `check` is the seam for recording attempts later; `publicContent()` stays the choke point for secrets. |
| Workflow | Public page and builder verified in a browser before done. |

Re-check after design: unchanged, no violations.

## Project Structure

```text
back-end/
├── src/main/resources/db/migration/V48__lesson_page_true_false_blocks.sql   (new)
├── src/main/java/com/kuky/backend/
│   └── lessons/
│       ├── model/PageBlock.java                   (publicContent(): TRUE_FALSE → {prompt})
│       ├── service/TrueFalseContent.java          (new: normalizer, matches(), isPlayable, explanation)
│       ├── service/PageBlockService.java          (create/update rules, top-level only, check dispatch)
│       ├── service/PageLayout.java                (TRUE_FALSE may not be grouped — as ACTIVITY/FILL_ANSWER)
│       ├── service/LessonPageService.java         (public view hides non-playable TRUE_FALSE)
│       └── dto/CheckAnswerRequest.java            (+ Boolean choice)
└── src/test/java/com/kuky/backend/lessons/        (TrueFalseContentTest, PageBlockPublicContentTest,
                                                    PageLayoutTest, TrueFalseBlockIntegrationTest)
front-end/src/
├── lib/pageBlocks.ts                    (types, TRUE_FALSE_* limits, create/update/check calls, trueFalseActions)
├── components/lessons/TrueFalseBlockView.tsx, BlockRenderer.tsx
├── components/admin/lessons/TrueFalseBlockCard.tsx, TrueFalseEditor.tsx, PageContentEditor.tsx (add button, noGroup, delete dialog, render)
└── i18n/locales/{es,en,ro}.ts           (builder strings; visitor labels reuse existing true/false keys)
```

**Structure Decision**: web app (existing `back-end/` + `front-end/`); slots into the `lessons` package and the page builder beside ACTIVITY and FILL_ANSWER. `SecurityConfig` needs no change (`…/check` is already `permitAll`).

## Risks

- **Leak via a missed path**: any non-admin path using `viewContent()` leaks `correct`. Mitigated by `publicContent()`, the integration test and a grep of `viewContent()` call sites.
- **Block-type lists scattered**: `TRUE_FALSE` must be added everywhere ACTIVITY/FILL_ANSWER appear (constraints, `PageLayout`, `noGroup`, delete dialog, renderer); a missed spot shows up as a layout 422 or a block that can be grouped. Covered by layout tests and manual check.
- **Guessing**: two options always succeed within two tries; accepted (spec Edge Cases).

## Complexity Tracking

*(empty — no constitution violations to justify)*
