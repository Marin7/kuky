# API Contract: Lesson Page Buttons

Errors use the standard `{"error":"CODE","message":"..."}` body. **No new endpoints**: `BUTTON` is a new accepted block `type` on the existing block endpoints (spec 062/063).

## Public

### `GET /api/v1/lessons/{lessonId}` (unchanged shape, additive)

A page's `blocks` may now contain:

```json
{ "id": "uuid", "type": "BUTTON",
  "content": { "label": "Empezar", "color": "green", "size": "LARGE" } }
```

`TEXT` and `IMAGE` blocks unchanged. The client falls back to the default color/size for an unrecognized value.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"BUTTON", content:{label, color, size}}` | `201 PageBlockAdminResponse` | appended last; `409 LESSON_PAGE_BLOCK_LIMIT_REACHED` (shared 30); `404 LESSON_PAGE_NOT_FOUND` |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content:{label, color, size}}` | `200 PageBlockAdminResponse` | full replacement of the three fields; type cannot change; `404 PAGE_BLOCK_NOT_FOUND` |
| list, reorder, delete | unchanged | | button blocks behave like text/image blocks |

`PageBlockAdminResponse.content` for a button is `{label, color, size}`.

### Validation (all `422 VALIDATION_ERROR`)

- `label` missing, not text, empty/whitespace-only after trimming, or longer than 40 characters.
- `color` not one of `primary | blue | green | amber | red | slate`.
- `size` not one of `SMALL | MEDIUM | LARGE`.
- `imageId` supplied with a `BUTTON` block (already rejected for any non-IMAGE type).
- Unknown extra keys in `content` are dropped, not an error.

Non-teacher callers: `401/403` as for every `/api/v1/admin/**` route.
