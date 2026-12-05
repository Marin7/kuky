# API Contract: Group Blocks

Errors use `{"error":"CODE","message":"..."}`. Changes are additive except that the layout request gains `groups`.

## Public

### `GET /api/v1/lessons/{lessonId}` (additive)

A page's `blocks` lists **top-level** blocks only. A group carries its children:

```json
{ "id": "uuid", "type": "GROUP", "row": 2, "content": {},
  "children": [
    { "id": "uuid", "type": "TEXT", "content": { "type": "doc", "content": [] } },
    { "id": "uuid", "type": "TEXT_INPUT", "content": { "label": "Tu respuesta" } }
  ] }
```

Children are in display order and have the same `type`/`content` shape as top-level blocks; their `row` is the 1-based row inside the group (children sharing it sit side by side). Other blocks have no `children`. An empty group has `children: []`.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

`PageBlockAdminResponse` gains `children` (same admin block shape, `row` inside the group) for `GROUP`; `position` of a child is its 1-based position inside the group.

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /lesson-pages/{pageId}/blocks` | `{type, content, imageId?, parentId?}` | `201` block | `type:"GROUP"` with `content:{}` creates an empty group (own row at the end). With `parentId`, the block is appended last inside that group. |
| `PUT /lesson-pages/{pageId}/blocks/layout` | `{rows:[[id…]], groups:{"<groupId>":[[id…]…]}}` | `200` top-level blocks (with `children`) | The page's complete arrangement. |
| `POST /lesson-page-blocks/{id}/ungroup` | — | `200` top-level blocks of the page | `id` must be a `GROUP`. |
| `PUT /lesson-page-blocks/{id}` | `{content, imageId?}` | `200` block | unchanged; works for children. |
| `DELETE /lesson-page-blocks/{id}` | — | `204` | A group deletes its children too. |
| `GET /lesson-pages/{pageId}/blocks` | — | `200` top-level blocks with `children` | |

### Layout validation (`422 VALIDATION_ERROR` unless noted)

- Every block of the page appears exactly once, either in `rows` or in one group's rows; nothing unknown or repeated.
- `rows`: 1–3 ids per row, no empty row (as today).
- Each key of `groups` must be a `GROUP` block listed in `rows`; a group has ≤ 10 ids in all, in rows of 1–2 ids → otherwise `409 GROUP_FULL`.
- A `GROUP` id may not appear inside a group list (no nesting).
- `groups` omitted/null is treated as `{}` (so it requires every block to be top-level).

### Other validation

- `parentId` on create: must be a `GROUP` of the same page (else 422); `404 PAGE_BLOCK_NOT_FOUND` if unknown; `409 GROUP_FULL` if it already has 4; `type:"GROUP"` with `parentId` → 422; `GROUP` with non-empty `content` → content is dropped (`{}` stored).
- `409 LESSON_PAGE_BLOCK_LIMIT_REACHED` when the page already has 100 blocks (groups and children all count). Ungroup and layout never hit it.
- Non-teacher callers: `401/403` as for every `/api/v1/admin/**` route.

### New error code

| Code | Status | When |
|------|--------|------|
| `GROUP_FULL` | 409 | a group would hold more than 10 children |
