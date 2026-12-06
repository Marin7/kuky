# Implementation Plan: Matching Activity Block

**Branch**: `077-matching-page-activity` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/077-matching-page-activity/spec.md`

## Summary

Add a lesson page block type `MATCHING`: a top-level, childless activity that **links existing `BUTTON`, `TEXT` and `IMAGE` blocks of the page** as its left and right items (up to 10 each), plus a one-to-one `leftId → rightId` answer key, an optional instruction and an optional explanation. Visitors pair items by selecting one of each, press **Comprobar** (server-side check, per-pair results), and after 3 wrong checks may use **Mostrar respuesta** (server-side reveal). Correct pairs and the explanation never reach non-teachers except through a check or reveal. It is built exactly like spec 074/075/076 activities: links live only in the block's JSONB `content`, no new table/column/endpoint; the existing teacher block endpoints and the public `check`/`reveal` endpoints are extended with a new branch. Homework `MATCHING` is untouched.

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start
**Primary Dependencies**: existing only — Jackson, `BlockLinks`, `PageBlockService.requireLinks`, Shadcn UI; **no new dependencies**
**Storage**: PostgreSQL 18; `lesson_page_blocks.content` JSONB; Flyway `V56` widens the `type` check and the no-nesting check (no data change)
**Testing**: JUnit — pure `MatchingContentTest`; extensions to `PageBlockPublicContentTest`, `PageLayoutTest`, `TheoryBlocksTest`; `MatchingBlockIntegrationTest` (CI Postgres only); manual browser run per `quickstart.md`
**Target Platform**: Web (SSR front-end + REST back-end)
**Project Type**: Web application (`front-end/` + `back-end/`)
**Performance Goals**: one request per check/reveal; ≤ 10 pairs so payloads are tiny
**Constraints**: pairs/explanation never in public lesson JSON; nothing stored from visitors; front-end limits mirror server limits (keep identical); keyboard and screen-reader operable
**Scale/Scope**: counts toward the page's 100-block limit; 1 migration, ~1 new back-end class + edits to ~6, ~6 new front-end components + edits to ~5

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS — reuses block table, endpoints, link validation and pattern of specs 074–076; selection-based pairing (no drag library work, no connector lines). |
| II. Component-Driven UI | PASS — named components (`MatchingBlockView`, `MatchingItem`, `MatchingEditor`, `MatchingBlockCard`, `MatchingPreview`), Shadcn `Button`/`Select`. |
| III. Evolution-Ready Architecture | PASS — API calls live in `lib/pageBlocks.ts`, not in components. |
| Workflow: verify UI in a browser | Planned in `quickstart.md`. |

No violations; Complexity Tracking not needed. Post-design re-check: still PASS.

## Project Structure

### Documentation (this feature)

```text
specs/077-matching-page-activity/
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
├── resources/db/migration/V56__matching_blocks.sql            # new
└── java/com/kuky/backend/lessons/
    ├── service/MatchingContent.java                           # new: normalize, without, playable, check, reveal, publicView
    ├── service/BlockLinks.java                                # roles LEFT, RIGHT; linkMap branch
    ├── service/PageBlockService.java                          # type const, normalizeContent, create (top level only), requireLinks (BUTTON/TEXT/IMAGE), unlink, check + reveal dispatch
    ├── service/PageLayout.java                                # MATCHING may not go in a group
    ├── model/PageBlock.java                                   # publicContent(): only {prompt}
    ├── service/LessonPageService.java                         # public view: tag linked blocks, add leftIds/rightIds, omit non-playable
    ├── dto/CheckAnswerRequest.java                            # + pairs: List<String>
    ├── dto/CheckAnswerResponse.java                           # reuse results (per left item)
    └── dto/RevealAnswerResponse.java                          # + pairs: List<String> (NON_NULL; answer becomes nullable)
back-end/src/test/java/com/kuky/backend/lessons/
    MatchingContentTest, MatchingBlockIntegrationTest, + extensions to existing tests
front-end/src/
├── lib/pageBlocks.ts                                          # types, limits, create/update/check/reveal, local check
├── lib/pageLayout.ts                                          # Arrangement.noGroup includes MATCHING
├── components/lessons/{BlockRenderer.tsx, MatchingContext.tsx, MatchingItem.tsx, MatchingBlockView.tsx}
├── components/admin/lessons/{PageContentEditor.tsx, LinkedBlocksPicker.tsx (allow types), MatchingEditor.tsx, MatchingBlockCard.tsx, MatchingPreview.tsx}
└── i18n/locales/{es,en,ro}.ts
CLAUDE.md                                                      # document the block (during implementation)
```

**Structure Decision**: Existing web-app layout; the block follows spec 075's linked drag-and-drop wiring (two link roles, public `*Ids` lists, provider-scoped state) and spec 070's reveal.

## Complexity Tracking

None.
