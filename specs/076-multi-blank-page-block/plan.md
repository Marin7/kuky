# Implementation Plan: Multi-Blank Activity Block

> **Revised 2026-12-06**: the block was reworked to link existing `TEXT_INPUT` blocks as blanks (like the other activities) instead of owning a `___` passage. Where this document mentions the passage, gaps or `alignBlanks`, read: linked text boxes (`blanks[].inputId`), `MultiBlankContext`/`LinkedBlankBox`, `blankIds`. See [data-model.md](data-model.md), [contracts/api.md](contracts/api.md) and the `CLAUDE.md` bullet.

**Branch**: `076-multi-blank-page-block` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/076-multi-blank-page-block/spec.md`

## Summary

Add a new lesson page block type `MULTI_BLANK`: a top-level, childless, **self-contained** activity holding a plain-text passage with `___` gaps, 1–10 gaps each with 1–10 accepted answers, and an optional explanation. Visitors type into inline inputs in the block, press **Comprobar**, and the server returns per-gap and overall results. Accepted answers and the explanation never reach non-teachers. No new table or endpoint: the block reuses `lesson_page_blocks` (one migration widens the type/no-nesting checks), the existing teacher block endpoints, and the existing public `POST /lesson-page-blocks/{id}/check` (a new `answers` branch). The homework MULTI_BLANK question and the FILL_ANSWER activity are untouched.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start
**Primary Dependencies**: existing only — Jackson, `BlankPassageParser` (`learning.service`), `FillAnswerContent.matchKey`, Shadcn UI; **no new dependencies**
**Storage**: PostgreSQL 18; `lesson_page_blocks.content` JSONB; Flyway `V55` widens two CHECK constraints (no data change)
**Testing**: JUnit — pure `MultiBlankContentTest`, `PageBlockPublicContentTest` extension, `PageLayoutTest`/`TheoryBlocksTest` extensions; `MultiBlankBlockIntegrationTest` (CI Postgres only); manual browser run per `quickstart.md`
**Target Platform**: Web (SSR front-end + REST back-end)
**Project Type**: Web application (`front-end/` + `back-end/`)
**Performance Goals**: check answers in one request; ≤ 10 gaps so payload is tiny
**Constraints**: answers/explanation never in public JSON; nothing stored from visitors; front-end limits mirror server limits (keep identical)
**Scale/Scope**: counts toward the page's existing 100-block limit; ~1 migration, ~3 new back-end classes touched, ~5 new front-end components

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS — reuses the block table, endpoints, parser and matching rule; no new abstraction or dependency. |
| II. Component-Driven UI | PASS — named components (`MultiBlankBlockView`, `MultiBlankEditor`, `MultiBlankBlockCard`, `MultiBlankPreview`), Shadcn `Input`/`Button`. |
| III. Evolution-Ready Architecture | PASS — API calls live in `lib/pageBlocks.ts`, not in components. |
| Workflow: verify UI in a browser | Planned in `quickstart.md`. |

No violations; Complexity Tracking not needed. Post-design re-check: still PASS.

## Project Structure

### Documentation (this feature)

```text
specs/076-multi-blank-page-block/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/api.md
└── checklists/requirements.md
```

### Source Code (touch list)

```text
back-end/src/main/
├── resources/db/migration/V55__multi_blank_blocks.sql        # new
└── java/com/kuky/backend/lessons/
    ├── service/MultiBlankContent.java                         # new: normalize, playable, check, publicView
    ├── service/PageBlockService.java                          # type const, normalizeContent, create (top-level only), check dispatch
    ├── service/PageLayout.java                                # MULTI_BLANK may not go in a group
    ├── model/PageBlock.java                                   # publicContent(): keep only {prompt}
    ├── service/LessonPageService.java                         # public view: omit non-playable
    ├── dto/CheckAnswerRequest.java                            # + answers: List<String>
    └── dto/CheckAnswerResponse.java                           # + results: List<Boolean> (NON_NULL)
back-end/src/test/java/com/kuky/backend/lessons/
    MultiBlankContentTest, MultiBlankBlockIntegrationTest, + extensions to existing tests
front-end/src/
├── lib/pageBlocks.ts                                          # types, limits, create/update/check, local check
├── lib/pageLayout.ts                                          # Arrangement.noGroup includes MULTI_BLANK
├── components/lessons/{BlockRenderer.tsx, MultiBlankBlockView.tsx}
├── components/admin/lessons/{PageContentEditor.tsx, MultiBlankEditor.tsx, MultiBlankBlockCard.tsx, MultiBlankPreview.tsx}
└── i18n/locales/{es,en,ro}.ts
CLAUDE.md                                                      # document the block (done in implementation)
```

**Structure Decision**: Existing web-app layout; the feature follows the FILL_ANSWER block's wiring (types, endpoints, theory-lesson exclusion, no-group rule) but, unlike spec 074–076 activities, links nothing.

## Complexity Tracking

None.
