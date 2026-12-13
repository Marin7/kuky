# Implementation Plan: Classify Activity Block

**Branch**: `087-classify-activity` | **Date**: 2026-12-13 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/087-classify-activity/spec.md`

## Summary

Add a lesson page block type `CLASSIFY`: a top-level, childless activity that **links 2–6 existing `GROUP` blocks of the page as its categories** and **up to 10 existing `BUTTON`, `TEXT` and `IMAGE` blocks as its items**, each item assigned to one category. Learners drag each item into a category group (or select item, then group); the item is drawn inside that group's frame after the group's own children while its original place keeps a faded outline. **Comprobar** is a server check (per-item results), **Mostrar respuesta** after 3 wrong checks. Built exactly like specs 074–077/086: links and assignments live only in the activity's JSONB `content`, no new table, column or endpoint; the existing block, `check` and `reveal` endpoints gain a `CLASSIFY` branch. The new parts are: a GROUP can now be a *linked* block (role `CATEGORY`), deleting/ungrouping a group unlinks the group itself, and an empty category group is rendered for visitors. See [research.md](research.md).

## Technical Context

**Language/Version**: Java 21 (Spring Boot 3.5); TypeScript 5 strict, React 19, TanStack Start

**Primary Dependencies**: existing only — Jackson, `BlockLinks`, `PageBlockService.requireLinks`, `PublicPageAssembler`, `SortContent.itemKey`, `@dnd-kit/core` (shared `DndContext` of `LinkedDragDropProvider` via `useDndMonitor`, as `SortProvider` does), Shadcn UI; **no new dependencies**

**Storage**: PostgreSQL 18; `lesson_page_blocks.content` JSONB; Flyway `V65__classify_blocks.sql` widens the type and no-nesting checks (no data change)

**Testing**: JUnit — pure `ClassifyContentTest`; extensions to `PageBlockPublicContentTest`, `PageLayoutTest`, `TheoryBlocksTest`; `ClassifyBlockIntegrationTest` (CI Postgres only); `npm run lint && npm run build`; manual browser run per [quickstart.md](quickstart.md)

**Target Platform**: Web (SSR front-end + REST back-end)

**Project Type**: Web application (`front-end/` + `back-end/`)

**Performance Goals**: one request per check/reveal; ≤ 10 items and ≤ 6 categories so payloads are tiny; assembly stays O(blocks) per page

**Constraints**: item→category assignments and explanation never in public JSON; nothing stored from learners; front-end limits mirror the server (keep identical); placing items never changes the stored layout or a group's 10-child limit; keyboard, touch and screen-reader operable; drag overlay scaled on slide pages; groups not linked as categories behave exactly as today

**Scale/Scope**: counts toward the 100-block page limit; 1 migration, 1 new back-end class + edits to ~9; ~6 new front-end components + 1 pure lib + edits to ~9

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|-----------|--------|
| I. Simplicity First | PASS — reuses the block table, endpoints, link validation, the assembler, `SortContent.itemKey`, `SortItemContent` and the shared dnd-kit context; categories reuse existing groups instead of a new container; no new dependency, table or column. |
| II. Component-Driven UI | PASS — named components (`ClassifyBlockView`, `ClassifyItem`, `ClassifyCategoryFrame`, `ClassifyEditor`, `ClassifyBlockCard`, `ClassifyPreview`), Shadcn `Button`/`Select`. |
| III. Evolution-Ready Architecture | PASS — API calls in `lib/pageBlocks.ts`; pure rules in `ClassifyContent` / `lib/classifyActivity.ts`. |
| Workflow: verify UI in a browser | Planned in `quickstart.md`. |

No violations; Complexity Tracking not needed. **Post-design re-check**: still PASS — the only cross-cutting changes (a GROUP as a linked block, group delete/ungroup unlinking, empty category frames) are small branches in existing code paths, not new layers.

## Project Structure

### Documentation (this feature)

```text
specs/087-classify-activity/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/api.md     # Phase 1
└── checklists/requirements.md
```

### Source Code (touch list)

```text
back-end/src/main/
├── resources/db/migration/V65__classify_blocks.sql            # new: widen type + no-nesting checks
└── java/com/kuky/backend/lessons/
    ├── service/ClassifyContent.java                           # new: normalize, without, categoryIds/itemIds, existingCategories/Items, itemOrder, isPlayable, problems, check, revealAssignments, publicView, explanation
    ├── service/BlockLinks.java                                # roles CATEGORY, CLASSIFY_ITEM; linkMap branch
    ├── service/PageBlockService.java                          # TYPE_CLASSIFY: normalizeContent, create (top level only), requireLinks (GROUP categories + BUTTON/TEXT/IMAGE items), linkedIdsOf, unlink (also on group delete/ungroup: the group id), check + reveal dispatch, adminOf loads links for GROUP
    ├── service/PublicPageAssembler.java                       # playable CLASSIFY: tag groups CATEGORY and items CLASSIFY_ITEM, content {prompt, categoryIds, itemIds}; hide non-playable
    ├── service/PageLayout.java                                # CLASSIFY may not go in a group
    ├── model/PageBlock.java                                   # publicContent(): only {prompt}
    ├── dto/CheckAnswerRequest.java                            # + assignments: List<String>
    ├── dto/CheckAnswerResponse.java                           # javadoc: results per item for CLASSIFY
    ├── dto/RevealAnswerResponse.java                          # + assignments: List<String> (NON_NULL)
    └── controller/LessonBlockCheckController.java             # pass assignments through
back-end/src/test/java/com/kuky/backend/lessons/
    ClassifyContentTest, ClassifyBlockIntegrationTest, + extensions to PageBlockPublicContentTest, PageLayoutTest, TheoryBlocksTest
front-end/src/
├── lib/pageBlocks.ts                                          # CLASSIFY types, LinkRole CATEGORY/CLASSIFY_ITEM, limits, DEFAULT_CLASSIFY, check/reveal calls, local checker
├── lib/classifyActivity.ts                                    # new, pure: categoryName, problems (mirror of ClassifyContent), place/unplace, local check/reveal
├── lib/pageLayout.ts                                          # Arrangement.noGroup includes CLASSIFY
├── lib/pageProgress.ts                                        # ACTIVITY_BLOCK_TYPES + CLASSIFY
├── components/lessons/{ClassifyContext.tsx, ClassifyItem.tsx, ClassifyCategoryFrame.tsx, ClassifyBlockView.tsx, BlockRenderer.tsx}
├── components/admin/lessons/{PageContentEditor.tsx, GroupBlockCard.tsx (badge), ClassifyEditor.tsx, ClassifyBlockCard.tsx, ClassifyPreview.tsx}
└── i18n/locales/{es,en,ro}.ts
CLAUDE.md                                                      # document the block (during implementation)
```

**Structure Decision**: Existing web-app layout. The block follows spec 077/086 wiring (BUTTON/TEXT/IMAGE links validated in `requireItemLinks`, provider-scoped state, check + reveal, `useDndMonitor` on the shared `DndContext`) and reuses `SortItemContent` to draw a placed item compactly inside a group frame. Unlike SORT, nothing is shuffled server-side: the item and category layout do not reveal the answer (research R3).

## Complexity Tracking

None.
