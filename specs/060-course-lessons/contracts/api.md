# API Contract: Lessons

Errors use `{"error":"CODE","message":"..."}`. Messages are in Spanish like the rest of the API.

## Public (no authentication)

### `GET /api/v1/units/{unitId}/lessons`
```json
{
  "unit": { "id": "6f1c…", "title": "Hablar del pasado", "description": "…",
            "courseId": "b1", "courseName": "B1" },
  "lessons": [
    { "id": "a91e…", "title": "El pretérito indefinido", "description": "Verbos regulares." }
  ]
}
```
`lessons` ordered by position; `[]` when none. `404 UNIT_NOT_FOUND` for an unknown unit id.

## Admin (ADMIN role — existing `/api/v1/admin/**` rule; 401/403 otherwise)

`LessonAdminResponse`: `{ id, unitId, title, description, position, createdAt, updatedAt }`

| Method & path | Body | Success | Notes |
|---------------|------|---------|-------|
| `GET /api/v1/admin/lessons` | — | `200 LessonAdminResponse[]` | all lessons, ordered by unit then position; client groups by course/unit |
| `POST /api/v1/admin/units/{unitId}/lessons` | `{title, description}` | `201 LessonAdminResponse` | appended last; `404 UNIT_NOT_FOUND` |
| `PUT /api/v1/admin/units/{unitId}/lessons/order` | `{orderedIds: [uuid…]}` | `200 LessonAdminResponse[]` | must be exactly the unit's lesson ids → else `422 VALIDATION_ERROR` |
| `PUT /api/v1/admin/lessons/{id}` | `{title, description}` | `200 LessonAdminResponse` | `404 LESSON_NOT_FOUND` |
| `PUT /api/v1/admin/lessons/{id}/unit` | `{unitId}` | `200 LessonAdminResponse` | appended to target; `404 UNIT_NOT_FOUND`, `409 DUPLICATE_LESSON_TITLE` |
| `DELETE /api/v1/admin/lessons/{id}` | — | `204` | hard delete; `404 LESSON_NOT_FOUND` |

### Changed existing endpoint
`DELETE /api/v1/admin/units/{id}` → `409 UNIT_HAS_LESSONS` when the unit still has lessons (unit and lessons untouched).

### Validation & errors
- `title`: required, non-blank, ≤ 100 chars; `description`: required, non-blank, ≤ 300 chars → `400 VALIDATION_ERROR` (bean validation).
- Duplicate title (case-insensitive, same unit) on create/edit/move → `409 DUPLICATE_LESSON_TITLE`.
- Reorder id-set mismatch → `422 VALIDATION_ERROR`.

## Not provided (by design)
No public list across units, no slide/progress endpoints (later features), no course changes.
