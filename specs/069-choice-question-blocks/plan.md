# Implementation Plan: Lesson Page Choice Questions

**Branch**: `069-choice-question-blocks` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/069-choice-question-blocks/spec.md`

## Summary

Add a **`CHOICE_QUESTION` block type** to the ordered, row-arranged, groupable block stack of specs 062–068. Content is `{prompt, options[2–4], correctIndex}` in the existing JSONB column — no new table or column. The public lesson response **omits `correctIndex`**; visitors click an option and a new public, read-only endpoint `POST /api/v1/lesson-page-blocks/{id}/check` answers `{correct}`. Nothing is stored. The builder preview checks locally because the teacher already knows the answer.

Approach (mirrors specs 064/067):

- **Migration `V45__lesson_page_choice_question_blocks.sql`**: widen `lesson_page_blocks_type_check` to include `'CHOICE_QUESTION'` (V44 is the latest).
- **Safe by construction**: pure `ChoiceQuestionContent.normalize` rebuilds content from a whitelist (see data-model); rendered as React text children, never HTML.
- **Answer never leaks**: `PageBlock.publicContent()` strips `correctIndex`; `LessonPageService.getLessonView` uses it for top-level blocks **and** group children. Admin responses keep `viewContent()`.
- **Check endpoint**: `PageBlockService.check(blockId, optionIndex)` (read-only transaction) → `{correct}`; exposed from `LessonViewController`; `SecurityConfig` gains `POST /api/v1/lesson-page-blocks/*/check` as `permitAll`. New small DTOs `CheckAnswerRequest`/`CheckAnswerResponse`; reuse `PageBlockNotFoundException` (404) and `IllegalArgumentException` (422).
- **Front-end**: `ChoiceQuestionBlockView` (shared by public page and preview, takes a `check` function), `ChoiceQuestionBlockEditor` (question, 2–4 option fields with add/remove, "correct" radio, live preview), `CHOICE_QUESTION` branches in `BlockRenderer`, `PageContentEditor` and `GroupBlockCard`/`GroupBlockFrame` (verify children dispatch through the same renderer), an **Añadir pregunta** action (top level and per group), types/constants/calls in `lib/pageBlocks.ts` (`checkChoiceAnswer`), i18n (es/en/ro). No new dependency.

## Technical Context

**Language/Version**: Java 21 (back-end); TypeScript 5 strict, Node 22 (front-end)

**Primary Dependencies**: existing only — Spring Boot 3.5, NamedParameterJdbcTemplate, Flyway 11; React 19, TanStack Router, Tailwind 4, Shadcn UI, react-i18next. **No new dependency.**

**Storage**: PostgreSQL 18 — constraint widening only

**Testing**: pure unit tests `ChoiceQuestionContentTest` and a `publicContent` test (local, no DB); `ChoiceQuestionBlockIntegrationTest` (CI, skipped locally) covering create/edit/validation/limit/group child/layout/delete/public view without `correctIndex`/check right-wrong-invalid/auth/no writes; manual browser verification of builder and public page.

**Target Platform**: Web (SSR front-end + REST API)

**Performance Goals**: One tiny request per click; no extra request on page load; content is tens of bytes.

**Constraints**: answer never in public data (FR-007); read-only, unauthenticated check (FR-008); shared block limit and groups unchanged; pages without questions unchanged (FR-012).

**Scale/Scope**: One teacher; ≤ 100 blocks per page.

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One migration line, one block type, one tiny endpoint, no stored attempts, no answer ids, no explanation text, no rate limiting. |
| II. Component-Driven UI | Pass. Named view and editor components; preview reuses the public view. |
| III. Evolution-Ready Architecture | Pass. The `check` function prop and the endpoint are the seam where a later activities feature records attempts; `publicContent()` is the choke point for any future secret-bearing block. |
| Development Workflow | Builder and public page verified in a running browser before completion. |

No violations; Complexity Tracking is empty.

## Project Structure

```text
specs/069-choice-question-blocks/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md
├── checklists/requirements.md
└── tasks.md             # created by /speckit-tasks

back-end/
├── src/main/resources/db/migration/V45__lesson_page_choice_question_blocks.sql   (new)
├── src/main/java/com/kuky/backend/
│   ├── config/SecurityConfig.java                  (+ POST check permitAll)
│   └── lessons/
│       ├── model/PageBlock.java                    (+ publicContent())
│       ├── service/ChoiceQuestionContent.java     (new, pure normalizer)
│       ├── service/PageBlockService.java           (+ TYPE_CHOICE_QUESTION, normalize branch, check())
│       ├── service/LessonPageService.java          (public view uses publicContent())
│       ├── controller/LessonViewController.java    (+ POST check)
│       └── dto/CheckAnswerRequest.java, CheckAnswerResponse.java   (new)
└── src/test/java/com/kuky/backend/lessons/
    ├── ChoiceQuestionContentTest.java             (new, pure unit)
    └── ChoiceQuestionBlockIntegrationTest.java    (new)

front-end/src/
├── lib/pageBlocks.ts                              (+ types, limits, create/update/check calls)
├── components/lessons/BlockRenderer.tsx           (+ CHOICE_QUESTION)
├── components/lessons/ChoiceQuestionBlockView.tsx (new, public + preview)
├── components/admin/lessons/ChoiceQuestionBlockEditor.tsx (new)
├── components/admin/lessons/PageContentEditor.tsx (+ "Añadir pregunta", editing)
└── i18n/locales/{es,en,ro}.ts                     (new strings)
```

**Structure Decision**: Stays in the existing `lessons` package; the only new routing surface is the single check endpoint, which sits with the other public lesson reads.

## Risks

- **Leak via a missed path**: any code path that serializes `viewContent()` to a non-admin leaks the answer. Mitigated by the integration test asserting absence at top level and in a group, and by grepping for `viewContent()` call sites during implementation.
- **Guessing**: 2–4 options can be brute-forced through the endpoint. Accepted (see spec edge cases); revisit if questions ever count toward a grade.

## Complexity Tracking

*(empty — no constitution violations to justify)*
