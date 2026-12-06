# API Contract: Linked Activity Answers

Changes to spec 069's contract. Errors: `{"error":"CODE","message":"..."}`. No new endpoints.

## Public

### `GET /api/v1/lessons/{lessonId}` (additive)

- A **playable** activity: `{ "id", "type":"ACTIVITY", "row", "content": { "prompt" } }` — **no `children`**, never `answerIds`, `correctButtonId` or `explanation`.
- A `BUTTON` of a playable activity (top level or inside a group) carries `"activityId": "<uuid>"` next to its usual fields. Buttons of non-playable activities and unlinked buttons omit it (inert).
- Non-playable activities are left out.

### `POST /api/v1/lesson-page-blocks/{activityId}/check` — unchanged contract

`{ "buttonId": "uuid" }` → `{correct}` (+ `explanation` when correct and non-empty). 404 `LESSON_PAGE_BLOCK_NOT_FOUND` unknown/non-activity/non-playable; 422 `VALIDATION_ERROR` when `buttonId` is missing or not in the activity's `answerIds`.

## Teacher-only (`/api/v1/admin/**`)

| Endpoint | Change |
|----------|--------|
| `POST /admin/lesson-pages/{pageId}/blocks` `{type:"ACTIVITY", content:{prompt, explanation, answerIds:[], correctButtonId:null}}` | top level only; `answerIds` may be given (validated as below); a `BUTTON` with `parentId` = an activity → 422 |
| `PUT /admin/lesson-page-blocks/{id}` on an activity | content `{prompt, explanation, answerIds, correctButtonId}` — the only way to link, unlink, reorder answers and choose the correct one |
| `PUT …/blocks/layout` | an activity id in `groups` → 422; activities hold nothing |
| `DELETE …/lesson-page-blocks/{id}` | button: removed from its activity (correct answer reset if needed); activity: buttons kept; group: its buttons are unlinked then deleted |

Admin responses: an activity carries `content.answerIds` and `correctButtonId`; each linked `BUTTON` carries `activityId`.

### Validation (`422 VALIDATION_ERROR` unless noted)

- an id in `answerIds` that is not a block of this page, not a `BUTTON`, duplicated, or linked to another activity;
- more than 4 → `409 ACTIVITY_FULL`;
- `correctButtonId` not in `answerIds`;
- `prompt`/`explanation` limits as before; unknown content keys dropped.
