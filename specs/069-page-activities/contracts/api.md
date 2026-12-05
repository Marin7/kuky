# API Contract: Lesson Page Activities

Errors use `{"error":"CODE","message":"..."}`. `ACTIVITY` is a new accepted block `type` on the existing block endpoints (specs 062/063/065/068), buttons are created inside it with `parentId`, and there is one new public endpoint.

## Public

### `GET /api/v1/lessons/{lessonId}` (unchanged shape, additive)

A page's `blocks` may contain a **playable** activity (incomplete ones are left out):

```json
{ "id": "uuid", "type": "ACTIVITY", "row": 2,
  "content": { "prompt": "¿Cómo se dice dog?" },
  "children": [
    { "id": "uuid", "type": "BUTTON", "row": 1, "content": { "label": "perro", "color": "primary", "size": "MEDIUM" } },
    { "id": "uuid", "type": "BUTTON", "row": 2, "content": { "label": "gato", "color": "primary", "size": "MEDIUM" } } ] }
```

`correctButtonId` and `explanation` are **never** present here.

### `POST /api/v1/lesson-page-blocks/{activityId}/check` (public, read-only)

Request: `{ "buttonId": "uuid" }`
Response `200`: `{ "correct": false }`, or `{ "correct": true }` plus `"explanation": "…"` when it is non-empty. Nothing else.

| Status | Code | When |
|--------|------|------|
| 404 | `LESSON_PAGE_BLOCK_NOT_FOUND` | unknown block, not an activity, or not playable |
| 422 | `VALIDATION_ERROR` | `buttonId` missing or not one of the activity's answers |

## Teacher-only (`/api/v1/admin/**`, ADMIN)

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"ACTIVITY", content:{prompt, explanation, correctButtonId:null}}` | `201` (with `children: []`) | top level only; `correctButtonId` must be null on create |
| `POST …/blocks` | `{type:"BUTTON", content:{label,color,size}, parentId:<activityId>}` | `201` | an answer; only `BUTTON` allowed (else 422); the 5th → `409 ACTIVITY_FULL` |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content:{prompt, explanation, correctButtonId}}` | `200` | `correctButtonId` must be one of the activity's children (else 422) |
| `PUT …/blocks/layout` | `{rows, groups:{<activityId>:[[a],[b],…]}}` | `200` | an activity's entry lists only its buttons, one per row, ≤ 4; moving the correct button out clears `correctButtonId` |
| `DELETE …/lesson-page-blocks/{id}` | | `204` | deleting an activity deletes its answers; deleting the correct answer clears `correctButtonId` |
| `POST …/ungroup` | | `422` | only groups can be ungrouped |

Admin responses **include** `correctButtonId` and `explanation`, and an activity carries its `children` (answers).

### Validation (all `422 VALIDATION_ERROR` unless noted)

- `prompt` missing/blank or longer than 300 after trimming; `explanation` not text or longer than 300; `correctButtonId` not a UUID/null or not a child.
- Anything but a `BUTTON` inside an activity; an activity inside a group or another activity.
- More than 4 answers: `409 ACTIVITY_FULL`.
- `imageId` supplied (already rejected for non-IMAGE types).
- Extra keys in `content` are dropped.

Non-teacher callers on admin routes: `401/403` as for every `/api/v1/admin/**` route.
