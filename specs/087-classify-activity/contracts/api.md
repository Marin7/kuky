# API Contract: Classify Activity Block (spec 087)

No new endpoints. Existing endpoints gain a `CLASSIFY` branch. Errors use `{"error","message"}` (see `contracts/api.md` at the repo level).

## Teacher (under `/api/v1/admin/**`, ADMIN only)

### `POST /admin/lesson-pages/{pageId}/blocks`

```json
{ "type": "CLASSIFY", "content": { "prompt": "", "explanation": "", "categoryIds": [], "items": [] } }
```

- 201 → `PageBlockAdminResponse` with full content.
- `parentId` set → 422 (top level only). Theory lesson page → 422. Page at block limit → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`.

### `PUT /admin/lesson-page-blocks/{id}` (link/unlink categories and items, order categories, assign)

```json
{ "content": {
    "prompt": "Clasifica las palabras según su género",
    "explanation": "Las palabras en -o suelen ser masculinas…",
    "categoryIds": ["<group Masculino>", "<group Femenino>"],
    "items": [
      { "id": "<button libro>", "categoryId": "<group Masculino>" },
      { "id": "<button mesa>",  "categoryId": "<group Femenino>" },
      { "id": "<image gato>",   "categoryId": null }
    ] } }
```

- 200 → updated admin block; draft marked changed.
- 422 `VALIDATION_ERROR`: prompt/explanation over 300; non-UUID id; duplicate id (within or across `categoryIds`/`items`); a category that is not a GROUP of the same page; an item that is not a BUTTON/TEXT/IMAGE of the same page; an id linked to another activity of any kind.
- A `categoryId` that is not in `categoryIds` is saved as `null` (the item stays linked, unassigned).
- 409 `ACTIVITY_FULL`: more than 6 categories or more than 10 items.

### Admin block responses

- CLASSIFY block: `content = {prompt, explanation, categoryIds, items}`.
- Linked GROUP: `activityId` = the CLASSIFY id, `activityRole` = `"CATEGORY"`.
- Linked BUTTON/TEXT/IMAGE: `activityId` = the CLASSIFY id, `activityRole` = `"CLASSIFY_ITEM"`.

### `DELETE /admin/lesson-page-blocks/{id}` and `POST /admin/lesson-page-blocks/{id}/ungroup`

Deleting or ungrouping a category GROUP removes it from `categoryIds` and sets its items' `categoryId` to `null`; deleting removes its children from `items` as well. Deleting a CLASSIFY keeps every linked block.

### `PUT /admin/lesson-pages/{id}/blocks/layout`

A CLASSIFY in `groups` → 422 (like other activities). Moving linked blocks never changes the content; an item moved into one of its activity's category groups only makes the activity non-playable.

### `GET /admin/lesson-pages/{id}/preview`

Same shape as the public lesson below, with the CLASSIFY's admin content merged with the derived `categoryIds`/`itemIds` (used for local checks).

## Public

### `GET /api/v1/lessons/{id}` (published only)

Playable CLASSIFY block:

```json
{ "id": "<classify>", "type": "CLASSIFY", "row": 4,
  "content": { "prompt": "Clasifica las palabras según su género",
               "categoryIds": ["<group Masculino>", "<group Femenino>"],
               "itemIds": ["<libro>", "<mesa>", "<gato>", "<casa>"] } }
```

Category group (may have no children):

```json
{ "id": "<group Masculino>", "type": "GROUP", "row": 2, "children": [ { "type": "TEXT", … } ],
  "activityId": "<classify>", "activityRole": "CATEGORY" }
```

Item:

```json
{ "id": "<libro>", "type": "BUTTON", "row": 1, "content": { "label": "libro", … },
  "activityId": "<classify>", "activityRole": "CLASSIFY_ITEM" }
```

Never present: `items` (assignments), `explanation`. `itemIds` is in page reading order. Non-playable CLASSIFY: absent; its groups and blocks appear untagged.

### `POST /api/v1/lesson-page-blocks/{classifyId}/check` (permitAll)

```json
{ "assignments": ["<group Masculino>", "<group Femenino>", "<group Femenino>", "<group Femenino>"] }
```

One category id per item, in `itemIds` order.

- 200 `{ "correct": false, "results": [true, true, false, true] }`
- 200 `{ "correct": true, "results": [true, true, true, true], "explanation": "…" }` (explanation only when correct and non-empty)
- 422: `assignments` missing, wrong length, contains null or an id that is not one of the activity's categories.
- 404 `LESSON_PAGE_BLOCK_NOT_FOUND`: unknown id, not published, or not playable.

### `POST /api/v1/lesson-page-blocks/{classifyId}/reveal` (permitAll)

- 200 `{ "assignments": ["<group Masculino>", "<group Femenino>", "<group Masculino>", "<group Femenino>"], "explanation": "…" }` (`explanation` omitted when empty; `RevealAnswerResponse.assignments` is `NON_NULL`).
- 404 as for check.

Nothing is stored by check or reveal.
