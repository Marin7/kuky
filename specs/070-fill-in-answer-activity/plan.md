# Implementation Plan: Fill-in-the-Answer Activity

**Branch**: `070-fill-in-answer-activity` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

Add a **`FILL_ANSWER` block type**: a top-level, childless activity with content `{prompt, answers[1..5], explanation}`. The teacher adds it with **Añadir actividad de completar** in the page builder, writes the question (a `___` marks where the box goes), lists the accepted answers and an optional explanation. Visitors receive only `{prompt}` for a playable block (≥ 1 answer); they type an answer and the server checks it via the existing public `POST /lesson-page-blocks/{id}/check` (now also accepting `{answer}`), and after 3 wrong tries a **Mostrar respuesta** button calls a new public `POST …/{id}/reveal`. Nothing is stored. Matching ignores case and extra spaces, keeps accents and punctuation (Unicode-normalised so composed/decomposed accents compare equal).

## Technical Context

Java 21 / Spring Boot 3.5 / NamedParameterJdbcTemplate / Flyway; React 19 / TanStack / Tailwind 4 / Shadcn / react-i18next (es/en/ro). **No new dependency.** PostgreSQL 18: `V47` only (widen the type and no-nesting constraints; no data conversion).

**Testing**: pure unit tests `FillAnswerContentTest` (normalize, matching, dedupe, limits) and a `FILL_ANSWER` case in `PageBlockPublicContentTest` / `PageLayoutTest` (run locally); `FillAnswerBlockIntegrationTest` (CI only, like the other block integration tests); front-end `npm run lint`, type-check, manual browser verification.

**Constraints**: answers/explanation never in the public lesson response (FR-009); only playable blocks delivered, checkable and revealable (FR-003); childless, top level only, never in a group (FR-001); shared 100-block page limit (FR-005); teacher-only writes (FR-012); existing pages and block types unchanged (FR-013).

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One new block type, no table/column, no stored attempts, no dependency. Reuses `PageBlock.publicContent()`, the check endpoint/controller, row layout and builder card pattern. |
| II. Component-Driven UI | Pass. `FillAnswerBlockView` (public + builder preview), `FillAnswerBlockCard`, `FillAnswerEditor` are named components; no raw DOM. |
| III. Evolution-Ready Architecture | Pass. API calls live in `lib/pageBlocks.ts`; `check`/`reveal` are the seam for recording attempts later; `publicContent()` stays the single choke point for secrets. |
| Workflow | Public page and builder verified in a browser before done. |

Re-check after design: unchanged, no violations.

## Project Structure

```text
back-end/
├── src/main/resources/db/migration/V47__lesson_page_fill_answer_blocks.sql   (new)
├── src/main/java/com/kuky/backend/
│   ├── config/SecurityConfig.java                 (permitAll already covers …/check; add …/reveal)
│   └── lessons/
│       ├── model/PageBlock.java                   (publicContent(): FILL_ANSWER → {prompt})
│       ├── service/FillAnswerContent.java         (new: normalizer, matches(), isPlayable, first answer)
│       ├── service/PageBlockService.java          (create/update rules, top-level & childless, check dispatch, reveal())
│       ├── service/PageLayout.java                (FILL_ANSWER is a leaf that may not be grouped — as ACTIVITY)
│       ├── service/LessonPageService.java         (public view hides non-playable FILL_ANSWER)
│       ├── controller/LessonBlockCheckController.java  (+ POST /{id}/reveal)
│       └── dto/CheckAnswerRequest.java (+answer), RevealAnswerResponse.java (new)
└── src/test/java/com/kuky/backend/lessons/        (FillAnswerContentTest, PageBlockPublicContentTest,
                                                    PageLayoutTest, FillAnswerBlockIntegrationTest)
front-end/src/
├── lib/pageBlocks.ts                    (types, FILL_ANSWER_* limits, create/update/check/reveal calls, normalizeAnswer)
├── lib/pageLayout.ts                    (noGroup includes FILL_ANSWER)
├── components/lessons/FillAnswerBlockView.tsx, BlockRenderer.tsx
├── components/admin/lessons/FillAnswerBlockCard.tsx, FillAnswerEditor.tsx, PageContentEditor.tsx
└── i18n/locales/{es,en,ro}.ts
```

**Structure Decision**: web app (existing `back-end/` + `front-end/`); the feature slots into the `lessons` package and the page builder beside ACTIVITY.

## Risks

- **Leak via a missed path**: any non-admin path using `viewContent()` leaks the answers. Mitigated by `publicContent()`, the integration test and a grep of `viewContent()` call sites.
- **Guessing / reveal bypass**: open-ended answers and an ungated reveal endpoint; accepted for ungraded practice (spec Edge Cases).
- **Matching drift**: the Java matcher and the builder-preview matcher (`normalizeAnswer`) must stay identical (trim, collapse whitespace, NFC, lower-case); covered by mirrored test vectors.
- **Layout engine coupling**: like ACTIVITY, the block is excluded from group arrangements (`noGroup`); covered by layout tests.

## Complexity Tracking

*(empty — no constitution violations to justify)*
