# API Contract: Sort Activity Block (spec 086)

No new endpoints. Existing endpoints gain a `SORT` branch. Errors use `{"error","message"}` (see `contracts/api.md` at the repo level).

## Teacher (under `/api/v1/admin/**`, ADMIN only)

### `POST /admin/lesson-pages/{pageId}/blocks`

```json
{ "type": "SORT", "content": { "prompt": "", "explanation": "", "itemIds": [] } }
```

- 201 → `PageBlockAdminResponse` with full content.
- `parentId` set → 422 (top level only). Theory lesson page → 422. Page at block limit → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`.

### `PUT /admin/lesson-page-blocks/{id}` (link, unlink, reorder = set correct order)

```json
{ "content": { "prompt": "Ordena la frase", "explanation": "Sujeto + verbo…",
               "itemIds": ["<button Yo>", "<button me>", "<button llamo>", "<button Ana>"] } }
```

- 200 → updated admin block; draft marked changed.
- 422 `VALIDATION_ERROR`: prompt/explanation over 300, non-UUID id, duplicate id, id not a BUTTON/TEXT/IMAGE of the same page, id linked to another activity of any kind.
- 409 `ACTIVITY_FULL`: more than 10 items.

### Admin block responses

- SORT block: `content = {prompt, explanation, itemIds}`.
- Linked BUTTON/TEXT/IMAGE: `activityId` = the SORT id, `activityRole` = `"SORT"`.

### `PUT /admin/lesson-pages/{id}/blocks/layout`

A SORT in `groups` → 422 (like other activities). Moving linked blocks never changes `itemIds`.

### `GET /admin/lesson-pages/{id}/preview`

Same shape as the public lesson below, with the SORT's admin content merged with `slotIds` (used for local checks).

## Public

### `GET /api/v1/lessons/{id}` (published only)

Playable SORT block:

```json
{ "id": "<sort>", "type": "SORT", "row": 3, "content": { "prompt": "Ordena la frase", "slotIds": ["<llamo>", "<Ana>", "<Yo>", "<me>"] } }
```

Each slot (the place of a linked block in reading order) carries the block **shown** there — e.g. the block at the first word's place is `llamo`:

```json
{ "id": "<llamo>", "type": "BUTTON", "row": 1, "content": { "label": "llamo", … }, "activityId": "<sort>", "activityRole": "SORT" }
```

Never present: `itemIds`, `explanation`. A new random arrangement per request, never the correct one. Non-playable SORT: absent; its blocks appear untagged in their own places.

### `POST /api/v1/lesson-page-blocks/{sortId}/check` (permitAll)

```json
{ "order": ["<block in slot 1>", "<block in slot 2>", "…"] }
```

- 200 `{ "correct": false, "results": [false, true, false, true] }`
- 200 `{ "correct": true, "results": [true, true, true, true], "explanation": "Sujeto + verbo…" }` (explanation only when correct and non-empty)
- 422: `order` missing, wrong length, not a permutation of the activity's existing items.
- 404 `LESSON_PAGE_BLOCK_NOT_FOUND`: unknown id, not published, or not playable.

Interchangeable items (same key: button label / text / picture + alt) count as right in each other's slot.

### `POST /api/v1/lesson-page-blocks/{sortId}/reveal` (permitAll)

- 200 `{ "order": ["<Yo>", "<me>", "<llamo>", "<Ana>"], "explanation": "…" }` (`explanation` omitted when empty; `RevealAnswerResponse.order` is `NON_NULL`).
- 404 as for check.

Nothing is stored by check or reveal.
