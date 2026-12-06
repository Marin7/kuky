# API Contract: Linked Drag-and-Drop Activity

Additive to specs 069/072/074. Errors: `{"error":"CODE","message":"..."}`. No new endpoints.

## Public

### `GET /api/v1/lessons/{lessonId}` (additive)

- A **playable** `DRAG_DROP_LINKED` block: `{ "id", "type":"DRAG_DROP_LINKED", "row", "content": { "prompt", "targetIds": ["uuid", …] } }` — `targetIds` = the existing targets in placement order. **Never** `itemIds`, `targets[].acceptedIds` or `explanation`. Non-playable ones are left out.
- A linked `BUTTON` / `TEXT_INPUT` of a playable activity (top level or inside a group) carries `"activityId": "<uuid>"` and `"activityRole": "ITEM"` (button) or `"TARGET"` (text box) next to its usual fields. Unlinked blocks and blocks of non-playable activities omit both (inert button, free-typing text box). Buttons linked to a select-one activity (spec 074) keep `activityId` and have no `activityRole`.

### `POST /api/v1/lesson-page-blocks/{activityId}/check`

Request `{ "placements": ["itemId"|null, …] }` — one entry per target, in `targetIds` order.

| Case | Result |
|------|--------|
| right (every target holds one of its accepted items, no item used twice) | `200 {"correct":true}` + `"explanation"` when non-empty |
| wrong (any mismatch, an empty entry, an unknown item id, a repeated item) | `200 {"correct":false}` |
| `placements` missing or length ≠ number of existing targets | `422 VALIDATION_ERROR` |
| unknown block / not a checkable activity / non-playable | `404 LESSON_PAGE_BLOCK_NOT_FOUND` |

`POST …/reveal` → `404` for this type. Nothing is stored.

## Teacher-only (`/api/v1/admin/**`)

| Endpoint | Change |
|----------|--------|
| `POST /admin/lesson-pages/{pageId}/blocks` `{type:"DRAG_DROP_LINKED", content:{…}}` | top level only (`parentId` → 422); empty draft allowed; theory pages → 422 |
| `PUT /admin/lesson-page-blocks/{id}` on this type | content `{prompt, explanation, itemIds, targets}` — the only way to link, unlink, reorder and set accepted items |
| `PUT …/blocks/layout` | this type's id in `groups` → 422 |
| `DELETE …/lesson-page-blocks/{id}` | button/text box: unlinked (removed from `itemIds`/`acceptedIds`/`targets`); activity: blocks kept; group: its linked blocks unlinked, then deleted |

Admin responses: the activity carries the full content; each linked block carries `activityId` and `activityRole`.

### Validation (`422 VALIDATION_ERROR` unless noted)

- an `itemIds` entry that is not a `BUTTON` of this page, or a `targets[].id` that is not a `TEXT_INPUT` of this page;
- a duplicate id (within or across lists), or a block already linked to another activity of any kind;
- > 10 items or > 10 targets → `409 ACTIVITY_FULL`; > 10 accepted → 422;
- an `acceptedIds` entry not in `itemIds`;
- `prompt`/`explanation` over 300.
