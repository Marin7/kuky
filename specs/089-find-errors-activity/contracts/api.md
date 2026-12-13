# API Contract: Find the Errors Activity Block (spec 089)

No new endpoints. Existing endpoints gain a `FIND_ERRORS` branch. Errors use `{"error","message"}` (see `contracts/api.md` at the repo level).

## Teacher (under `/api/v1/admin/**`, ADMIN only)

### `POST /admin/lesson-pages/{pageId}/blocks`

```json
{ "type": "FIND_ERRORS", "content": { "prompt": "", "explanation": "", "items": [] } }
```

- 201 → `PageBlockAdminResponse` with full content.
- `parentId` set → 422 (top level only). Theory lesson page → 422. Page at block limit → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`.

### `PUT /admin/lesson-page-blocks/{id}` (link, unlink, mark, correct)

```json
{ "content": { "prompt": "Encuentra los 2 errores", "explanation": "Con «yo» el verbo es «tengo»…",
               "items": [
                 { "id": "<Yo>",    "wrong": false, "correction": "" },
                 { "id": "<tiene>", "wrong": true,  "correction": "tengo" },
                 { "id": "<veinte>","wrong": false, "correction": "" },
                 { "id": "<año>",   "wrong": true,  "correction": "años" } ] } }
```

- 200 → updated admin block; draft marked changed.
- 422 `VALIDATION_ERROR`: prompt/explanation over 300, correction over 100, correction on an item not marked wrong, `wrong` not a boolean, non-UUID or duplicate id, id not a BUTTON/TEXT/IMAGE of the same page, id linked to another activity of any kind.
- 409 `ACTIVITY_FULL`: more than 20 items.

### Admin block responses

- FIND_ERRORS block: `content = {prompt, explanation, items}`.
- Linked BUTTON/TEXT/IMAGE: `activityId` = the activity id, `activityRole` = `"FIND_ITEM"`.

### `PUT /admin/lesson-pages/{id}/blocks/layout`

A FIND_ERRORS in `groups` → 422 (like other activities). Moving linked blocks never changes `items`.

### `GET /admin/lesson-pages/{id}/preview`

Same shape as the public lesson below, with the activity's admin content merged with `errorCount` and `itemIds` (used for local checks).

## Public

### `GET /api/v1/lessons/{id}` (published only)

Playable FIND_ERRORS block:

```json
{ "id": "<act>", "type": "FIND_ERRORS", "row": 3,
  "content": { "prompt": "Encuentra los 2 errores", "errorCount": 2, "itemIds": ["<Yo>", "<tiene>", "<veinte>", "<año>"] } }
```

`itemIds` are the existing items in page reading order. Each item keeps its own place and content, tagged:

```json
{ "id": "<tiene>", "type": "BUTTON", "row": 1, "content": { "label": "tiene", … }, "activityId": "<act>", "activityRole": "FIND_ITEM" }
```

Never present: `items`, `wrong`, `correction`, `explanation`. Non-playable activity: absent; its blocks appear untagged.

### `POST /api/v1/lesson-page-blocks/{activityId}/check` (permitAll)

```json
{ "selected": ["<tiene>", "<Yo>"] }
```

- 200 `{ "correct": false, "results": [true, false] }` — one per selected id, request order; nothing about unmarked blocks.
- 200 `{ "correct": true, "results": [true, true], "explanation": "Con «yo»…", "corrections": { "<tiene>": "tengo", "<año>": "años" } }` — `explanation` only when non-empty; `corrections` only non-empty ones, omitted when none.
- 422: `selected` missing, size ≠ `errorCount`, duplicate id, id not an existing item of the activity.
- 404 `LESSON_PAGE_BLOCK_NOT_FOUND`: unknown id, not published, or not playable.

Judged by block identity: two blocks with the same label are different items.

### `POST /api/v1/lesson-page-blocks/{activityId}/reveal` (permitAll)

- 200 `{ "errorIds": ["<tiene>", "<año>"], "corrections": { "<tiene>": "tengo", "<año>": "años" }, "explanation": "…" }` (`errorIds` in reading order; empty fields omitted, `NON_NULL`).
- 404 as for check.

Nothing is stored by check or reveal.
