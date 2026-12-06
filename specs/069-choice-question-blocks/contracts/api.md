# API Contract: Lesson Page Choice Questions

Errors use `{"error":"CODE","message":"..."}`. One new public endpoint; otherwise `CHOICE_QUESTION` is a new accepted block `type` on the existing block endpoints (specs 062/063/065/068).

## Public

### `GET /api/v1/lessons/{lessonId}` (unchanged shape, additive)

A page's `blocks` (and a group's `children`) may contain:

```json
{ "id": "uuid", "type": "CHOICE_QUESTION", "row": 2,
  "content": { "prompt": "¿Cómo se dice dog?", "options": ["perro", "gato", "pájaro"] } }
```

`content.correctIndex` is **never** present here.

### `POST /api/v1/lesson-page-blocks/{blockId}/check` (new, `permitAll`)

Request: `{ "optionIndex": 0 }`
Response `200`: `{ "correct": true }` or `{ "correct": false }` — nothing else.

| Status | Code | When |
|--------|------|------|
| 404 | `PAGE_BLOCK_NOT_FOUND` | no such block, or the block is not a `CHOICE_QUESTION` |
| 422 | `VALIDATION_ERROR` | `optionIndex` missing, not an integer, or outside `0..options.length-1` |

Read-only: writes nothing, needs no cookie, works for signed-out visitors.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"CHOICE_QUESTION", content:{prompt, options, correctIndex}, parentId?}` | `201 PageBlockAdminResponse` | appended as its own row (or last in the group); `409 LESSON_PAGE_BLOCK_LIMIT_REACHED`, `409 GROUP_FULL`; `404 LESSON_PAGE_NOT_FOUND` |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content:{prompt, options, correctIndex}}` | `200 PageBlockAdminResponse` | type cannot change; `404 PAGE_BLOCK_NOT_FOUND` |
| list, `PUT …/blocks/layout`, `ungroup`, delete | unchanged | | questions behave like other blocks |

Admin responses **include** `correctIndex` (the editor needs it).

### Validation (all `422 VALIDATION_ERROR`)

- `prompt` missing/blank or longer than 300 characters after trimming.
- `options` not an array of 2–4 texts; any option blank or longer than 100 characters; two options equal ignoring case.
- `correctIndex` missing, not an integer, or out of range.
- `imageId` supplied (already rejected for any non-IMAGE type).
- Extra keys in `content` are dropped.

Non-teacher callers on admin routes: `401/403` as for every `/api/v1/admin/**` route.
