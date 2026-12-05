# API Contract: Page Content Blocks

Errors use the standard `{"error":"CODE","message":"..."}` body.

## Public (changed)

### `GET /api/v1/lessons/{lessonId}` (no authentication; already open in `SecurityConfig`)

Each page gains a `blocks` array (additive; existing fields unchanged):

```json
{
  "lesson": { "id": "uuid", "title": "…", "description": "…",
              "unitId": "uuid", "unitTitle": "…", "courseId": "a1", "courseName": "A1" },
  "pages": [
    { "id": "uuid", "title": "…", "description": "",
      "blocks": [ { "id": "uuid", "type": "TEXT", "content": { "type": "doc", "content": [ … ] } } ] }
  ]
}
```

`blocks` is ordered by position, `[]` when the page has none (max 30). `content` is already normalized (see `data-model.md`). Unknown lesson → `404 LESSON_NOT_FOUND` (unchanged).

## Teacher-only (`/api/v1/admin/**`, ADMIN)

`PageBlockAdminResponse`: `{id, lessonPageId, type, content, position, createdAt, updatedAt}` (`position` is 1-based).

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `PUT /api/v1/admin/lessons/{lessonId}/pages/order` | `{ "orderedIds": [uuid…] }` (the lesson's complete page list in the new order) | `200 LessonPageAdminResponse[]` in the new order; `422 VALIDATION_ERROR` if the ids don't match the lesson's pages exactly; `404 LESSON_NOT_FOUND` |
| `GET /api/v1/admin/lesson-pages/{id}` | — | `200 LessonPageAdminResponse` (the existing page DTO from spec 061) | context for the editor (title, description, `lessonId` for the back link); `404 LESSON_PAGE_NOT_FOUND` |
| `GET /api/v1/admin/lesson-pages/{pageId}/blocks` | — | `200 PageBlockAdminResponse[]` | ordered; `404 LESSON_PAGE_NOT_FOUND` |
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"TEXT", content}` | `201 PageBlockAdminResponse` | appended last; `404 LESSON_PAGE_NOT_FOUND`; `409 LESSON_PAGE_BLOCK_LIMIT_REACHED` at 30 |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content}` | `200 PageBlockAdminResponse` | `type` cannot change; `404 LESSON_PAGE_BLOCK_NOT_FOUND` |
| `PUT /api/v1/admin/lesson-pages/{pageId}/blocks/order` | `{ids:[uuid,…]}` | `200 PageBlockAdminResponse[]` | full list of the page's block ids in the new order; mismatch → `422 VALIDATION_ERROR`; `404 LESSON_PAGE_NOT_FOUND` |
| `DELETE /api/v1/admin/lesson-page-blocks/{id}` | — | `204` | hard delete, remaining blocks renumbered; `404 LESSON_PAGE_BLOCK_NOT_FOUND` |

**Validation** (`TEXT`): `content` is normalized server-side (unsafe/unknown parts removed, headings mapped to the two permitted levels, disallowed link targets stripped to plain text). After normalization, visible text must be 1–10,000 characters → otherwise `422 VALIDATION_ERROR`. Missing `type`/`content` or an unsupported `type` → `400 VALIDATION_ERROR` (bean validation) / `422` for an unknown type value. The response always returns the **normalized** content that was stored. Unauthenticated → 401, non-admin → 403.

## Front-end routes

- `/lecciones/{lessonId}?pagina=N` — unchanged behaviour; each page now also renders its `blocks` below title/description. A page with `blocks: []` renders as before.
- `/panel/paginas/{pageId}` — admin-only content editor (add/edit/move/delete text blocks, back link to the Lecciones tab). Non-admins are redirected as on the other `/panel/*` routes. Unknown page → not-found message with a back link.
