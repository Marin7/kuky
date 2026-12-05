# API Contract: Lesson Pages

Errors use the standard `{"error":"CODE","message":"..."}` body.

## Public

### `GET /api/v1/lessons/{lessonId}` (no authentication; opened in `SecurityConfig`)

```json
{
  "lesson": { "id": "uuid", "title": "…", "description": "…",
              "unitId": "uuid", "unitTitle": "…", "courseId": "a1", "courseName": "A1" },
  "pages": [ { "id": "uuid", "title": "…", "description": "" } ]
}
```

`pages` ordered by position, `[]` when none (max 50). Page number = index + 1. `404 LESSON_NOT_FOUND` for an unknown id.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

`LessonPageAdminResponse`: `{id, lessonId, title, description, position, createdAt, updatedAt}` (`position` is 1-based).

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `GET /api/v1/admin/lessons/{lessonId}/pages` | — | `200 LessonPageAdminResponse[]` | ordered; `404 LESSON_NOT_FOUND` |
| `POST /api/v1/admin/lessons/{lessonId}/pages` | `{title, description}` | `201 LessonPageAdminResponse` | appended last; `404 LESSON_NOT_FOUND`; `409 LESSON_PAGE_LIMIT_REACHED` at 50 |
| `PUT /api/v1/admin/lesson-pages/{id}` | `{title, description}` | `200 LessonPageAdminResponse` | `404 LESSON_PAGE_NOT_FOUND` |
| `DELETE /api/v1/admin/lesson-pages/{id}` | — | `204` | hard delete, remaining pages renumbered; `404 LESSON_PAGE_NOT_FOUND` |

Request validation: `title` required, ≤100 (blank → `400 VALIDATION_ERROR`); `description` ≤300, may be empty/absent-as-empty. Unauthenticated → 401, non-admin → 403.

## Front-end route

`/lecciones/{lessonId}?pagina=N` — `N` 1-based; missing/invalid/out-of-range is clamped to the nearest valid page and the URL corrected (no page error). Lesson with zero pages → "no content yet" state. Unknown lesson → not-found message with link back.
