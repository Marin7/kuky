# Research: Linked Activity Answers

## R1. Where to store the links
- **Decision**: ordered `answerIds` array inside the activity's JSONB `content`.
- **Rationale**: requested by the brief; no schema change; answer order is the list order, independent of layout; deleting an activity unlinks automatically.
- **Alternatives**: `activity_id` FK column on buttons (DB-enforced uniqueness and `ON DELETE SET NULL`, but needs a separate order column and splits the model in two); join table (heavier, no gain).
- **Consequence**: uniqueness, same-page and ≤ 4 are enforced by the service under the page-row lock; button/group deletion must clean `answerIds` in code.

## R2. Editing API
- **Decision**: reuse `PUT /admin/lesson-page-blocks/{id}` with `answerIds`; no link/unlink endpoints.
- **Rationale**: link, unlink, reorder and correct-answer change are one atomic content save, validated together.

## R3. Public wiring
- **Decision**: public button JSON carries `activityId` only when its activity is playable.
- **Rationale**: tells the front-end which buttons are answers without revealing the correct one; non-playable activities leave their buttons inert (spec assumption).

## R4. Visitor state across scattered buttons
- **Decision**: a React context per page keyed by activity id.
- **Alternatives**: lifting state in the renderer (prop drilling through rows/groups) — rejected.

## R5. Migration
- **Decision**: re-parent child buttons (ids preserved) and shift following top-level positions; no limit check.
- **Rationale**: ids unchanged ⇒ `answerIds` and `correctButtonId` exact; overflow pages tolerated per spec FR-019.
- **Note**: legacy `lesson_page_blocks_group_no_nesting_check` stays valid (activities remain top level); only the service stops accepting a button parent of type ACTIVITY.
