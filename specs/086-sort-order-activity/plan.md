# Implementation Plan: Sort Activity Block

**Branch**: `086-sort-order-activity` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/086-sort-order-activity/spec.md`

## Summary

Add a lesson page block type `SORT`: a top-level, childless activity that **links up to 10 existing `BUTTON`, `TEXT` and `IMAGE` blocks of the page** and lists them in their correct order. The linked blocks **stay in their places**; those places, in page reading order, are the positions. When the page is assembled for learners the server shuffles which linked block is shown in which place (never the correct arrangement), so the answer never leaves the server. Learners swap blocks (drag one onto another, or select two), press **Comprobar** (server check, per-position results, duplicates interchangeable), and after 3 wrong checks may use **Mostrar respuesta**. Built exactly like specs 074–077: links only in JSONB `content`, no new table/column/endpoint; the existing block, `check` and `reveal` endpoints gain a `SORT` branch. See [research.md](research.md).

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start
**Primary Dependencies**: existing only — Jackson, `BlockLinks`, `PageBlockService.requireLinks`, `PublicPageAssembler`, `@dnd-kit/core`, Shadcn UI; **no new dependencies**
**Storage**: PostgreSQL 18; `lesson_page_blocks.content` JSONB; Flyway `V64__sort_blocks.sql` widens the type and no-nesting checks (no data change)
**Testing**: JUnit — pure `SortContentTest`; extensions to `PageBlockPublicContentTest`, `PageLayoutTest`, `TheoryBlocksTest`; `SortBlockIntegrationTest` (CI Postgres only); manual browser run per [quickstart.md](quickstart.md)
**Target Platform**: Web (SSR front-end + REST back-end)
**Project Type**: Web application (`front-end/` + `back-end/`)
**Performance Goals**: one request per check/reveal; ≤ 10 items so payloads are tiny; shuffle is O(n) per page view
**Constraints**: correct order/explanation never in public JSON, and the public placement never the correct one; public lesson response not cached across visitors; nothing stored from learners; front-end limits and `itemKey` mirror the server (keep identical); keyboard, touch and screen-reader operable; slide scaling for the drag overlay
**Scale/Scope**: counts toward the 100-block page limit; 1 migration, 1 new back-end class + edits to ~8; ~6 new front-end components + edits to ~7

## Constitution Check

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS — reuses the block table, endpoints, link validation and the assembler; swap-based reordering with the existing dnd-kit; no new dependency or table. |
| II. Component-Driven UI | PASS — named components (`SortBlockView`, `SortItem`, `SortEditor`, `SortBlockCard`, `SortPreview`), Shadcn `Button`. |
| III. Evolution-Ready Architecture | PASS — API calls in `lib/pageBlocks.ts`; pure rules in `SortContent` / `lib/sortActivity.ts`. |
| Workflow: verify UI in a browser | Planned in `quickstart.md`. |

No violations; Complexity Tracking not needed. **Post-design re-check**: still PASS (the server-side shuffle lives in the existing assembler; no new layer).

## Project Structure

### Documentation (this feature)

```text
specs/086-sort-order-activity/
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
├── resources/db/migration/V64__sort_blocks.sql                # new: widen type + no-nesting checks
└── java/com/kuky/backend/lessons/
    ├── service/SortContent.java                               # new: normalize, without, existingItems, slotOrder, itemKey, isPlayable, shuffle, check, revealOrder, publicView
    ├── service/RichTextDocument.java                          # + plainText(doc) for itemKey (if no helper exists)
    ├── service/BlockLinks.java                                # role SORT; linkMap branch
    ├── service/PageBlockService.java                          # TYPE_SORT, normalizeContent, create (top level only), requireLinks (BUTTON/TEXT/IMAGE), linkedIdsOf, unlink, check + reveal dispatch
    ├── service/PublicPageAssembler.java                       # playable SORT: shuffle shown block per slot, tag role SORT, content {prompt, slotIds}; hide non-playable
    ├── service/PageLayout.java                                # SORT may not go in a group
    ├── model/PageBlock.java                                   # publicContent(): only {prompt}
    ├── dto/CheckAnswerRequest.java                            # + order: List<String>
    └── dto/RevealAnswerResponse.java                          # + order: List<String> (NON_NULL)
back-end/src/test/java/com/kuky/backend/lessons/
    SortContentTest, SortBlockIntegrationTest, + extensions to PageBlockPublicContentTest, PageLayoutTest, TheoryBlocksTest
front-end/src/
├── lib/pageBlocks.ts                                          # SORT types, limits, DEFAULT_SORT, create/update/check/reveal, local checker
├── lib/sortActivity.ts                                        # pure: itemKey, swap, local check/shuffle (mirrors SortContent)
├── lib/pageLayout.ts                                          # Arrangement.noGroup includes SORT
├── lib/pageProgress.ts                                        # ACTIVITY_BLOCK_TYPES + SORT
├── components/lessons/{SortContext.tsx, SortItem.tsx, SortBlockView.tsx, BlockRenderer.tsx}
├── components/admin/lessons/{PageContentEditor.tsx, LinkedBlocksPicker.tsx, SortEditor.tsx, SortBlockCard.tsx, SortPreview.tsx}
└── i18n/locales/{es,en,ro}.ts
CLAUDE.md                                                      # document the block (during implementation)
```

**Structure Decision**: Existing web-app layout. The block follows spec 077's wiring (BUTTON/TEXT/IMAGE links, provider-scoped state, check + reveal) and spec 075's drag layer (`@dnd-kit`, portalled/scaled `DragOverlay` on slides); the only new mechanism is the server-side slot shuffle in `PublicPageAssembler` (research R3).

## Complexity Tracking

None.
