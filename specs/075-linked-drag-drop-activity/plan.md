# Implementation Plan: Linked Drag-and-Drop Activity

**Branch**: `075-linked-drag-drop-activity` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

## Summary

A new top-level block type `DRAG_DROP_LINKED` whose JSONB content links existing `BUTTON` blocks as draggable **items** and existing `TEXT_INPUT` blocks as drop **targets** of the same page, with the accepted items per target. Same shape of solution as spec 074: no new table or column, links live only in the activity's content and are edited with the existing `PUT /admin/lesson-page-blocks/{id}`; validation and cleanup are application-side under the page lock. The public lesson tags each linked block of a *playable* activity with `activityId` + `activityRole` (`ITEM`/`TARGET`) and never carries accepted items or the explanation; the existing public `POST …/check` gains the `placements` dispatch for this type (target order, item id or null). On the front-end a page-level provider wires scattered blocks together: linked buttons become draggable, linked text boxes become drop targets, one drag context for the whole page. The self-contained `DRAG_DROP` activity is untouched.

## Technical Context

**Language/Version**: Java 21 / Spring Boot 3.5 (back-end); TypeScript 5 strict, React 19, TanStack Start (front-end)
**Primary Dependencies**: existing only (`@dnd-kit/core` already used by spec 065/072); no new dependency
**Storage**: PostgreSQL 18, Flyway — next migration **V52** (widens `lesson_page_blocks.type` check and the no-nesting check); no new table/column
**Testing**: JUnit (`LinkedDragDropContentTest`, `PageLayoutTest`, `PageBlockPublicContentTest`), integration tests in CI (`LinkedDragDropBlockIntegrationTest`), front-end lint/build, browser verification (quickstart)
**Target Platform**: web (desktop + touch)
**Project Type**: web application (`back-end/` + `front-end/`)
**Performance Goals**: none beyond existing page loads; one extra check call per **Comprobar**
**Constraints**: accepted items/explanation never public; 100-block page limit counts every block; activity never in a group; linked blocks may be in groups; one block ↔ at most one activity of any kind; theory lessons unaffected
**Scale/Scope**: ≤ 10 items, ≤ 10 targets, ≤ 10 accepted items per target, ≤ 100 blocks/page

## Constitution Check

- **Simplicity First**: PASS. No table/endpoint added; links in existing JSONB content; reuses the 074 link/unlink mechanics (generalized, not duplicated), the 072 placement helpers (`lib/dragDropPlacement.ts`, exclusive mode) and the shared check endpoint. A page-level drag provider is introduced only because items and targets are now scattered blocks.
- **Component-Driven UI**: PASS. New named components (`LinkedDragDropBlockView`, `LinkedItemButton`, `LinkedTargetBox`, `LinkedDragDropProvider`, builder card/editor/picker); existing `ButtonBlockView`/`TextInputBlockView` reused.
- **Evolution-Ready**: PASS. Data access stays in `lib/pageBlocks.ts`; components never call `fetch`.
- **Workflow**: UI verified in a running browser (quickstart step 3–6).

No violations.

## Design decisions

Details and alternatives in [research.md](research.md).

1. **New block type** `DRAG_DROP_LINKED` (not a layout of `DRAG_DROP`): the existing activity's content and public view are shaped around `___`/pictures and a bank; mixing a third mode would touch every branch of a 379-line class. Cost: V52 widening two CHECK constraints.
2. **Content** `{prompt, explanation, itemIds:[uuid], targets:[{id:uuid, acceptedIds:[uuid]}]}`; `LinkedDragDropContent.normalize` (pure) — prompt 0–300 optional, explanation 0–300, `itemIds` 0–10 distinct, `targets` 0–10 distinct ids, `acceptedIds` 0–10 distinct, each ⊆ `itemIds` (else 422); over 10 items/targets → `409 ACTIVITY_FULL` (existing exception, message parameterized). Empty lists are valid while building (an empty draft is created first, like ACTIVITY); playability is separate.
3. **Link rules in the service** (`PageBlockService.requireLinks` generalized): every `itemId` is a `BUTTON` and every `targets[].id` a `TEXT_INPUT` of this page; none already linked by *any other* activity of *either* kind. A shared helper `BlockLinks.linkMap(pageBlocks)` (replaces `ActivityContent.linkMap`) returns `blockId → {activityId, role}` over both kinds and is used by admin reads, public view and the cross-kind uniqueness check.
4. **Cleanup** (`unlink`): deleting a button/text box/group removes the ids from every activity of both kinds — for the new kind: from `itemIds`, from every `acceptedIds`, or the whole target entry; the activity row itself is never deleted, and deleting an activity unlinks by vanishing.
5. **Playable** ⇔ ≥ 2 `itemIds` resolving to existing buttons, ≥ 1 target resolving to an existing text box, and every existing target has ≥ 1 accepted id among the existing items. Non-playable: left out of the public lesson, `check` → 404, its blocks untagged (inert button / free-typing box).
6. **Public JSON**: `PageBlock.publicContent()` for the new type returns `{prompt, targetIds}` (existing targets, in order — needed so the client builds the placements array in the order the server expects; targets are not secret) built from scratch. Linked blocks carry `activityId` + `activityRole`. Never `acceptedIds`, `itemIds`, `explanation`.
7. **Check**: `POST /lesson-page-blocks/{id}/check` with `{placements:[itemId|null,…]}` (existing request field); length ≠ number of existing targets → 422; right ⇔ each placement is in its target's accepted list **and** no item is used twice (an item sits in one target — spec Clarifications); empty/unknown → wrong; explanation only when right and non-empty. No reveal (404).
8. **Layout**: `PageLayout` child-type rule and `PageBlockService.create` parent rule add the new type to the "top level only" list; V52 adds it to the no-nesting CHECK; front-end `Arrangement.noGroup` + `TheoryBlocks` unchanged (whitelist already excludes it).
9. **Front-end wiring**: `LinkedDragDropProvider` (inside `BlockRenderer`'s existing provider) owns one `DndContext` (`PointerSensor`, 6 px) and per-activity state `{placements, selectedItemId, status, failed}` keyed by `activityId`, reusing `placeChip(…, reusable=false)`/`removeFromBlank`/`isComplete`. `BlockView` renders a tagged BUTTON with role `ITEM` through `LinkedItemButton` (draggable, click = select, shown as placed when in a target) and a TEXT_INPUT with role `TARGET` through `LinkedTargetBox` (droppable; label caption kept; shows placed item text or "drop here"; click: place the selected item, else empty a filled target). `LinkedDragDropBlockView` shows prompt, Comprobar (disabled until every target filled), feedback and explanation in the activity block. Keyboard/screen-reader path = select then activate (same as 072), plus a live region.
10. **Builder**: **Añadir actividad de arrastrar con bloques** (top level only, `Arrangement.noGroup`) → `LinkedDragDropEditor` (prompt, explanation, `LinkedBlocksPicker` for items and for targets with unlink/reorder, accepted-items checkboxes per target); `LinkedDragDropBlockCard` lists labels, missing requirements and a try-it preview (self-contained mini drag context, local check against admin content); linked BUTTON/TEXT_INPUT cards show the badge **Elemento de una actividad** / **Destino de una actividad** naming the activity (reusing the 074 badge component). Optimistic layout saves never touch links.

## Project Structure

```text
specs/075-linked-drag-drop-activity/   spec.md plan.md research.md data-model.md quickstart.md contracts/api.md

back-end/src/main/
  resources/db/migration/V52__linked_drag_drop_blocks.sql                (new)
  java/com/kuky/backend/lessons/
    service/LinkedDragDropContent.java   (new: normalize, accessors, isPlayable, matches)
    service/BlockLinks.java              (new: cross-kind linkMap / role)
    service/ActivityContent.java         (linkMap delegated to BlockLinks)
    service/PageBlockService.java        (create/update/requireLinks/unlink/check dispatch, TYPE_*)
    service/PageLayout.java              (new type top-level only)
    service/LessonPageService.java       (tag activityId+role, hide non-playable)
    model/PageBlock.java                 (publicContent for the new type)
    dto/PageBlockResponse.java, dto/PageBlockAdminResponse.java   (+ activityRole)
    exception/ActivityFullException.java (message parameter)
back-end/src/test/java/com/kuky/backend/lessons/
    LinkedDragDropContentTest, PageLayoutTest, PageBlockPublicContentTest, LinkedDragDropBlockIntegrationTest

front-end/src/
  lib/pageBlocks.ts, lib/pageLayout.ts (noGroup list)
  components/lessons/LinkedDragDropContext.tsx, LinkedDragDropBlockView.tsx,
                     LinkedItemButton.tsx, LinkedTargetBox.tsx (new), BlockRenderer.tsx
  components/admin/lessons/LinkedDragDropEditor.tsx, LinkedDragDropBlockCard.tsx,
                           LinkedBlocksPicker.tsx (new), PageContentEditor.tsx, badges on button/text-input cards
  i18n/locales/{es,en,ro}.ts
CLAUDE.md                              new "Linked drag-and-drop activity" note; contracts documented here
```

## Complexity Tracking

None.
