# Implementation Plan: Lesson Page Activities

**Branch**: `069-page-activities` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

## Summary

Add an **`ACTIVITY` block type**: a top-level container (like `GROUP`) whose `BUTTON` children are its answers, with content `{prompt, explanation, correctButtonId}`. The teacher builds it in the page builder (**Añadir actividad**, then **Añadir respuesta** for each answer, mark one correct). Visitors only receive **playable** activities (≥ 2 answers and a correct one), without the correct answer or explanation; a new public, read-only `POST /api/v1/lesson-page-blocks/{id}/check` with `{buttonId}` returns `{correct}` (+ `explanation` when right). Nothing is stored.

Reworks the first iteration of this feature (a self-contained `CHOICE_QUESTION`, V45); V46 replaces and converts it.

## Technical Context

Java 21 / Spring Boot 3.5 / NamedParameterJdbcTemplate / Flyway; React 19 / TanStack / Tailwind 4 / Shadcn / react-i18next. **No new dependency.** PostgreSQL 18: `V46` only (constraints + data conversion).

**Testing**: pure unit tests `ActivityContentTest`, `PageBlockPublicContentTest`, activity cases in `PageLayoutTest` (run locally); `ActivityBlockIntegrationTest` (CI only); manual browser verification.

**Constraints**: answer/explanation never in public data (FR-010); only playable activities shown (FR-004); only buttons inside, ≤ 4, never nested (FR-003); shared 100-block page limit (FR-007); teacher-only writes (FR-013); other pages unchanged (FR-014).

## Constitution Check

| Principle | Assessment |
|-----------|------------|
| I. Simplicity First | Pass. One block type reusing the group mechanism (children, rows, lock, cascade) and the existing button; no new table, no stored attempts, no new dependency. |
| II. Component-Driven UI | Pass. `ActivityBlockView` (public + preview), `ActivityBlockCard`, `ActivityDetailsEditor`; `ButtonBlockView` gains optional `onClick/state/bare`. |
| III. Evolution-Ready Architecture | Pass. The `check` function/endpoint is the seam for recording attempts later; `publicContent()` is the choke point for secrets; the `type` discriminator accepts further activity types. |
| Workflow | Builder and public page verified in a browser. |

## Project Structure

```text
back-end/
├── src/main/resources/db/migration/V46__lesson_page_activity_blocks.sql   (new)
├── src/main/java/com/kuky/backend/
│   ├── config/SecurityConfig.java, GlobalExceptionHandler.java   (check permitAll; ACTIVITY_FULL)
│   └── lessons/
│       ├── model/PageBlock.java                  (publicContent())
│       ├── service/ActivityContent.java          (new: normalizer, isPlayable)
│       ├── service/PageBlockService.java         (ACTIVITY create/update/delete/layout rules, check())
│       ├── service/PageLayout.java               (activity entries in the groups map)
│       ├── service/LessonPageService.java        (public view: publicContent + hide non-playable)
│       ├── exception/ActivityFullException.java  (new)
│       ├── controller/LessonBlockCheckController.java, dto/CheckAnswer{Request,Response}.java
└── src/test/java/com/kuky/backend/lessons/       (ActivityContentTest, PageBlockPublicContentTest,
                                                   PageLayoutTest, ActivityBlockIntegrationTest)
front-end/src/
├── lib/pageBlocks.ts, lib/pageLayout.ts          (activity types/calls; Arrangement.noGroup)
├── components/lessons/ActivityBlockView.tsx, ButtonBlockView.tsx, BlockRenderer.tsx
├── components/admin/lessons/ActivityBlockCard.tsx, ActivityDetailsEditor.tsx, PageContentEditor.tsx
└── i18n/locales/{es,en,ro}.ts
```

## Risks

- **Leak via a missed path**: any non-admin path serializing `viewContent()` leaks the answer. Mitigated by `publicContent()`, the integration test, and a grep for `viewContent()` call sites.
- **Guessing**: 2–4 answers can be brute-forced through the endpoint; accepted (see spec).
- **Layout engine coupling**: activities live outside the generic `groups` arrangement in the builder (`noGroup`); the save merges their answer order back. Covered by the layout integration tests.

## Complexity Tracking

*(empty — no constitution violations to justify)*
