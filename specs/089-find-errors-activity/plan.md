# Implementation Plan: Find the Errors Activity Block

**Branch**: `089-find-errors-activity` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/089-find-errors-activity/spec.md`

## Summary

Add a lesson page block type `FIND_ERRORS`: a top-level, childless activity that **links up to 20 existing `BUTTON`, `TEXT` and `IMAGE` blocks of the page** as its items and marks each one wrong or correct, with an optional correction on each wrong item. The linked blocks stay where the teacher placed them. Learners mark blocks they think are wrong, capped at the number of errors (shown to them), and press **Comprobar**: the server judges by **block identity** and returns right/wrong for each marked block only, plus the corrections and explanation when everything is right. After 3 wrong checks, **Mostrar respuesta** reveals the errors. Built exactly like specs 077/086/087: links only in JSONB `content`, no new table/column/endpoint; the existing block, `check` and `reveal` endpoints gain a `FIND_ERRORS` branch. See [research.md](research.md).

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start
**Primary Dependencies**: existing only — Jackson, `BlockLinks`, `PageBlockService.requireItemLinks`, `PublicPageAssembler`, `SortContent.ITEM_TYPES`/`readingOrder`, Shadcn UI; **no new dependencies** (no drag-and-drop needed)
**Storage**: PostgreSQL 18; `lesson_page_blocks.content` JSONB; Flyway `V66__find_errors_blocks.sql` widens the type and no-nesting checks (no data change)
**Testing**: JUnit — pure `FindErrorsContentTest`; extensions to `PageBlockPublicContentTest`, `PageLayoutTest`, `TheoryBlocksTest`; `FindErrorsBlockIntegrationTest` (CI Postgres only); manual browser run per [quickstart.md](quickstart.md)
**Target Platform**: Web (SSR front-end + REST back-end)
**Project Type**: Web application (`front-end/` + `back-end/`)
**Performance Goals**: one request per check/reveal; ≤ 20 items so payloads are tiny
**Constraints**: which items are wrong, the corrections and the explanation never in public JSON; a wrong check never reveals unmarked errors; nothing stored from learners; front-end limits mirror the server (keep identical); keyboard, touch and screen-reader operable; works inside groups and on slide pages
**Scale/Scope**: counts toward the 100-block page limit; 1 migration, 1 new back-end class + edits to ~9; ~6 new front-end components + edits to ~8

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS — reuses the block table, endpoints, link validation (`requireItemLinks`) and the assembler; selection is plain click state, no new dependency or table. |
| II. Component-Driven UI | PASS — named components (`FindErrorsBlockView`, `FindErrorsItem`, `FindErrorsEditor`, `FindErrorsBlockCard`, `FindErrorsPreview`), Shadcn `Button`/`Checkbox`/`Input`. |
| III. Evolution-Ready Architecture | PASS — API calls in `lib/pageBlocks.ts`; pure rules in `FindErrorsContent` / `lib/findErrorsActivity.ts`. |
| Workflow: verify UI in a browser | Planned in `quickstart.md`. |

No violations; Complexity Tracking not needed. **Post-design re-check**: still PASS (no new layer; the public shape only adds `errorCount` and `itemIds`).

## Project Structure

### Documentation (this feature)

```text
specs/089-find-errors-activity/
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
├── resources/db/migration/V66__find_errors_blocks.sql            # new: widen type + no-nesting checks
└── java/com/kuky/backend/lessons/
    ├── service/FindErrorsContent.java                            # new: normalize, without, itemIds, existingItems, errorIds, isPlayable, check, corrections, publicView
    ├── service/BlockLinks.java                                   # role FIND_ITEM; linkMap branch
    ├── service/PageBlockService.java                             # TYPE_FIND_ERRORS, normalizeContent, create (top level only), requireLinks → requireItemLinks, linkedIdsOf, unlink, check + reveal dispatch
    ├── service/PublicPageAssembler.java                          # playable: tag items FIND_ITEM, content {prompt, errorCount, itemIds}; hide non-playable
    ├── service/PageLayout.java                                   # FIND_ERRORS may not go in a group
    ├── model/PageBlock.java                                      # publicContent(): only {prompt}
    ├── dto/CheckAnswerRequest.java                               # + selected: List<String>
    ├── dto/CheckAnswerResponse.java                              # + corrections: Map<String,String> (NON_NULL)
    └── dto/RevealAnswerResponse.java                             # + errorIds: List<String>, corrections: Map<String,String> (NON_NULL)
back-end/src/test/java/com/kuky/backend/lessons/
    FindErrorsContentTest, FindErrorsBlockIntegrationTest, + extensions to PageBlockPublicContentTest, PageLayoutTest, TheoryBlocksTest
front-end/src/
├── lib/pageBlocks.ts                                             # FIND_ERRORS types, limits, defaults, create/update/check/reveal
├── lib/findErrorsActivity.ts                                     # pure: toggle with cap, local check/reveal, problems (mirrors FindErrorsContent)
├── lib/pageLayout.ts                                             # Arrangement.noGroup includes FIND_ERRORS
├── lib/pageProgress.ts                                           # ACTIVITY_BLOCK_TYPES + FIND_ERRORS
├── components/lessons/{FindErrorsContext.tsx, FindErrorsItem.tsx, FindErrorsBlockView.tsx, BlockRenderer.tsx}
├── components/admin/lessons/{PageContentEditor.tsx, LinkedBlocksPicker.tsx (reuse), FindErrorsEditor.tsx, FindErrorsBlockCard.tsx, FindErrorsPreview.tsx, badge in the block cards}
└── i18n/locales/{es,en,ro}.ts
CLAUDE.md                                                         # document the block (during implementation)
```

**Structure Decision**: Existing web-app layout. The block follows spec 077/086 wiring (BUTTON/TEXT/IMAGE links via `requireItemLinks`, provider-scoped state, check + reveal, `BlockView` role branch) without the drag layer: an item is a toggle, rendered by `FindErrorsItem` like `MatchingItem` (ring + icon, Enter/Space, links inside text do not navigate, button audio still plays).

## Complexity Tracking

None.
