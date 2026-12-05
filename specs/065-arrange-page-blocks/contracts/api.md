# API Contract Changes: Arrange Page Elements

Base path `/api/v1`. Error body `{"error":"CODE","message":"..."}` as elsewhere.

## Blocks gain `row`

`PageBlockAdminResponse` (admin) and `PageBlockResponse` (public, inside each page of `GET /lessons/{id}`) both add:

| Field | Type | Meaning |
|-------|------|---------|
| `row` | integer ≥ 1 | 1-based row number; blocks with the same `row` are side by side, left-to-right in array order; rows ascend with array order |

Arrays remain in reading order (`display_order`). Legacy blocks have `row == position` (each its own row). Clients that ignore `row` still get a valid vertical order.

## Replaced endpoint

| Removed | Added |
|---------|-------|
| `PUT /admin/lesson-pages/{pageId}/blocks/order` `{ids:[…]}` | `PUT /admin/lesson-pages/{pageId}/blocks/layout` |

### `PUT /api/v1/admin/lesson-pages/{pageId}/blocks/layout` (ADMIN only, under the existing `/api/v1/admin/**` matcher)

Request:

```json
{ "rows": [["<blockId>", "<blockId>"], ["<blockId>"]] }
```

- `rows` is the page's complete arrangement: every block of the page exactly once; each row 1–3 ids, left-to-right; rows top-to-bottom.
- Response `200`: `PageBlockAdminResponse[]` in the new reading order, each with its new `row`.

| Status | When |
|--------|------|
| 200 | applied |
| 400 `VALIDATION_ERROR` | `rows` missing/null (bean validation) |
| 401/403 | not signed in / not ADMIN |
| 404 `LESSON_PAGE_NOT_FOUND` | unknown page |
| 422 `VALIDATION_ERROR` | an id missing, unknown or repeated; an empty row; a row over 3 blocks |

Atomic: on any error nothing changes. Concurrent saves are serialized by the page lock; last write wins.

## Unchanged

`GET/POST /admin/lesson-pages/{id}/blocks` (POST appends the block as its own row), `PUT/DELETE /admin/lesson-page-blocks/{id}` (DELETE compacts rows), `GET /lessons/{id}` (public, now with `row`), image content endpoints.
