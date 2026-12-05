# API Contract: Units

Errors use `{"error":"CODE","message":"..."}`. Messages are in Spanish like the rest of the API.

## Public (no authentication)

### `GET /api/v1/courses/{id}`  *(extended)*
```json
{
  "id": "b1", "name": "B1",
  "units": [
    { "id": "6f1c…", "title": "Hablar del pasado", "description": "Pretérito indefinido e imperfecto." }
  ]
}
```
`units` ordered by position; `[]` when none. `404 COURSE_NOT_FOUND` for an unknown id. `GET /api/v1/courses` is unchanged.

## Admin (ADMIN role — existing `/api/v1/admin/**` rule; 401/403 otherwise)

`UnitAdminResponse`: `{ id, courseId, title, description, position, createdAt, updatedAt }`

| Method & path | Body | Success | Notes |
|---------------|------|---------|-------|
| `GET /api/v1/admin/courses/{courseId}/units` | — | `200 UnitAdminResponse[]` ordered | `404 COURSE_NOT_FOUND` |
| `POST /api/v1/admin/courses/{courseId}/units` | `{title, description}` | `201 UnitAdminResponse` | appended last |
| `PUT /api/v1/admin/courses/{courseId}/units/order` | `{orderedIds: [uuid…]}` | `200 UnitAdminResponse[]` | must be exactly the course's unit ids → else `422 VALIDATION_ERROR` |
| `PUT /api/v1/admin/units/{id}` | `{title, description}` | `200 UnitAdminResponse` | `404 UNIT_NOT_FOUND` |
| `PUT /api/v1/admin/units/{id}/course` | `{courseId}` | `200 UnitAdminResponse` | appended to target; `404 COURSE_NOT_FOUND`, `409 DUPLICATE_UNIT_TITLE` |
| `DELETE /api/v1/admin/units/{id}` | — | `204` | hard delete; `404 UNIT_NOT_FOUND` |

### Validation & errors
- `title`: required, non-blank, ≤ 100 chars; `description`: required, non-blank, ≤ 300 chars → `400 VALIDATION_ERROR` (bean validation).
- Duplicate title (case-insensitive, same course) on create/edit/move → `409 DUPLICATE_UNIT_TITLE`.
- Reorder id-set mismatch → `422 VALIDATION_ERROR`.

## Not provided (by design)
No public units list, no course create/rename/delete (FR-014), no lessons or progress endpoints (later features).
