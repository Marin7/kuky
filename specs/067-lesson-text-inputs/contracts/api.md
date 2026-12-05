# API Contract: Lesson Page Text Inputs

Errors use `{"error":"CODE","message":"..."}`. **No new endpoints**: `TEXT_INPUT` is a new accepted block `type` on the existing block endpoints (specs 062/063/065). No endpoint receives visitor-typed text.

## Public

### `GET /api/v1/lessons/{lessonId}` (unchanged shape, additive)

A page's `blocks` may contain:

```json
{ "id": "uuid", "type": "TEXT_INPUT", "row": 2, "content": { "label": "Tu respuesta" } }
```

`TEXT`, `IMAGE`, `BUTTON` unchanged.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"TEXT_INPUT", content:{label}}` | `201 PageBlockAdminResponse` | appended as its own row; `409 LESSON_PAGE_BLOCK_LIMIT_REACHED` (shared 30); `404 LESSON_PAGE_NOT_FOUND` |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content:{label}}` | `200 PageBlockAdminResponse` | type cannot change; `404 PAGE_BLOCK_NOT_FOUND` |
| list, `PUT …/blocks/layout`, delete | unchanged | | text inputs behave like other blocks |

### Validation (all `422 VALIDATION_ERROR`)

- `label` present but not text, or longer than 100 characters after trimming. A missing/empty label is valid (stored `""`).
- `imageId` supplied with a `TEXT_INPUT` block (already rejected for any non-IMAGE type).
- Extra keys in `content` are dropped.

Non-teacher callers: `401/403` as for every `/api/v1/admin/**` route.
