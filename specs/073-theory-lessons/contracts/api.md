# API Contract Changes: Theory Lessons

Only changes to existing endpoints; no new endpoints. Error body: `{"error":"CODE","message":"..."}`.

## Teacher (`/api/v1/admin/**`, ADMIN)

### `POST /api/v1/admin/units/{unitId}/lessons`
Request gains optional `kind`:
```json
{ "title": "Presente de indicativo", "description": "Teoría", "kind": "THEORY" }
```
- `kind`: `"REGULAR"` (default when omitted/null) or `"THEORY"`; any other value → `422 VALIDATION_ERROR`.
- For `THEORY` the response is the lesson; its single page already exists (`GET /admin/lessons/{id}/pages` returns one page titled like the lesson, empty description).

### `GET /api/v1/admin/lessons`, create/update/move/reorder responses
`LessonAdminResponse` gains `"kind": "REGULAR" | "THEORY"`. `PUT /admin/lessons/{id}` does not take `kind` (the update request has no such field, so a sent value is ignored). Move keeps `kind`.

### `POST /api/v1/admin/lessons/{id}/pages`
On a THEORY lesson → `409 THEORY_LESSON_SINGLE_PAGE`.

### `DELETE /api/v1/admin/lesson-pages/{id}`
On the page of a THEORY lesson → `409 THEORY_LESSON_SINGLE_PAGE`.

### `GET /api/v1/admin/lesson-pages/{id}`
`LessonPageAdminResponse` gains `"lessonKind": "REGULAR" | "THEORY"` (the builder uses it to hide disallowed elements).

### `POST /api/v1/admin/lesson-pages/{id}/blocks`
On a THEORY lesson's page, `type` ∉ {`TEXT`,`IMAGE`,`GROUP`}, or a child (`parentId`) whose type ∉ {`TEXT`,`IMAGE`} → `422 VALIDATION_ERROR` ("Las lecciones de teoría solo admiten texto, imágenes y grupos."). Update/delete/layout/ungroup unchanged.

## Public

### `GET /api/v1/units/{id}/lessons`
Each lesson gains `"kind"`.

### `GET /api/v1/lessons/{id}`
`lesson` gains `"kind"`. Pages/blocks unchanged (a THEORY lesson returns exactly one page).

## Compatibility
Additive only; omitted `kind` on create ⇒ `REGULAR`, so existing clients and regular lessons behave as before.
