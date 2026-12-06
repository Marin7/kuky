# Implementation Plan: Linked Activity Answers

**Branch**: `074-linked-activity-answers` | **Date**: 2026-12-06 | **Spec**: [spec.md](spec.md)

## Summary

An `ACTIVITY` block stops being a container. Its content gains `answerIds` (ordered, ≤ 4 ids of existing `BUTTON` blocks of the same page, top level or inside a group); `correctButtonId` must be one of them. Buttons stay ordinary blocks in the normal layout. The public lesson tags each linked button of a *playable* activity with an `activityId`; the front-end wires those buttons to their activity through a page-level context, and the activity block shows prompt, feedback and explanation. A Flyway migration re-parents each activity's child buttons to top level right after it (ids preserved, so `answerIds`/`correctButtonId` are exact).

## Technical Context

**Language/Version**: Java 21 / Spring Boot 3.5 (back-end); TypeScript 5 strict, React 19, TanStack Start (front-end)
**Storage**: PostgreSQL 18, Flyway (next migration **V51**); no new table or column
**Testing**: JUnit (`ActivityContentTest`, `PageLayoutTest`), integration tests (CI Postgres), front-end lint/build, browser check
**Constraints**: correct answer/explanation never public; 100-block page limit counts every block; activities never in groups; theory lessons unaffected
**Scale/Scope**: ≤ 100 blocks/page, ≤ 4 answers/activity

## Constitution Check

- **Simplicity First**: PASS. No new table/endpoint: links live in the activity's existing JSONB `content`, edited through the existing `PUT /admin/lesson-page-blocks/{id}`. One React context for the page-level wiring, introduced because answers are no longer inside the activity.
- **Component-Driven UI**: PASS. Existing `ActivityBlockView`/`ButtonBlockView` reused; new `ActivityAnswersPicker` component.
- **Evolution-Ready**: PASS. Data access stays in `lib/` and API modules.
- **Workflow**: UI verified in a running browser (quickstart).

No violations.

## Design decisions

1. **Link storage = activity content** (`{prompt, explanation, answerIds, correctButtonId}`), as requested; no `activity_id` column. Uniqueness ("one activity per button") is enforced by the service under the existing page-row lock (`lockPage`), by scanning the page's activities. See [research.md](research.md).
2. **Cleanup on button removal is application-side**: `PageBlockService.delete` removes the id from its activity's `answerIds` (and nulls `correctButtonId` if it was the correct one). Deleting a **group** cascades to its child buttons in the DB, so the service first collects the group's button ids and unlinks them. Deleting an activity needs nothing (links vanish with the content).
3. **Reads**: admin responses include `answerIds` in the activity content and `activityId` on each linked button; public responses include `activityId` only on buttons of a *playable* activity and never `correctButtonId`/`explanation` (`PageBlock.publicContent()` for ACTIVITY stays `{prompt}`).
4. **Check**: same endpoint/contract; answers = `answerIds` instead of `findChildren`. Playable = ≥ 2 answers that still exist as buttons + a correct one among them.
5. **Layout**: `PageLayout.validate` drops the activity-as-container branch; an activity key in `groups` → 422; activity as a child → 422 (unchanged). `Arrangement.noGroup` on the front-end stays.
6. **Front-end wiring**: `ActivityProvider` (page-level context keyed by `activityId`: `status`, `wrongId`, `correctId`, `check`) wraps the page renderer. `ActivityBlockView` renders prompt + feedback/explanation from the context; `BlockRenderer` renders a button carrying `activityId` through `ButtonBlockView` with `onClick/state` from the context, otherwise inert. In the builder the context's checker compares locally (admin content carries `correctButtonId`).
7. **Migration V51**: for every `ACTIVITY` with `BUTTON` children: shift later top-level `display_order`/`row_index` by the child count, set children `parent_block_id = NULL` with consecutive positions right after the activity (each its own row), write `answerIds` (child order) into the content, keep `correctButtonId`. Overlimit pages are left as is (no cap in SQL).

## Project Structure

```text
specs/074-linked-activity-answers/   spec.md plan.md research.md data-model.md quickstart.md contracts/api.md

back-end/src/main/
  resources/db/migration/V51__linked_activity_answers.sql      (new)
  java/com/kuky/backend/lessons/
    service/ActivityContent.java     answerIds normalize, isPlayable(answers by ids)
    service/PageBlockService.java    link validation, create (no parent activity), delete cleanup, check
    service/PageLayout.java          no activity container
    service/LessonPageService.java   public view: activityId tagging, playable filter
    model/PageBlock.java, dto/PageBlockResponse.java, dto/PageBlockAdminResponse.java   activityId
back-end/src/test/java/com/kuky/backend/lessons/
    ActivityContentTest, PageLayoutTest, ActivityBlockIntegrationTest (link/unlink/delete/migration/leak)

front-end/src/
  lib/pageBlocks.ts, lib/pageLayout.ts
  components/lessons/ActivityBlockView.tsx, ButtonBlockView.tsx, BlockRenderer.tsx, ActivityContext.tsx (new)
  components/admin/lessons/ActivityBlockCard.tsx, ActivityDetailsEditor.tsx, ActivityAnswersPicker.tsx (new), button card badge, PageContentEditor.tsx
  i18n/locales/{es,en,ro}.ts
CLAUDE.md                            rewrite "Page activities"
```

## Complexity Tracking

None.
