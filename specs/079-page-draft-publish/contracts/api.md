# API Contract: Draft and Publish for Lesson Pages (079)

All `/api/v1/admin/**` endpoints are ADMIN-only (existing `SecurityConfig` matcher). Errors use the existing `{"error","message"}` shape.

## New endpoints

### `POST /api/v1/admin/lesson-pages/{id}/publish`

Makes the page's current saved draft its published version (title, description, all blocks, arrangement, activity links). It is atomic, and idempotent for a page that is already `PUBLISHED`.

- **200** → `LessonPageAdminResponse` (with `status: "PUBLISHED"`, `publishedAt` set)
- **404** `LESSON_PAGE_NOT_FOUND`

### `POST /api/v1/admin/lesson-pages/{id}/discard`

Resets the draft to an exact copy of the published version.

- **200** → `LessonPageAdminResponse` (`status: "PUBLISHED"`)
- **404** `LESSON_PAGE_NOT_FOUND`
- **409** `LESSON_PAGE_NOT_PUBLISHED`: the page has never been published (new error code; add to the root `contracts/api.md` and `GlobalExceptionHandler`)

### `GET /api/v1/admin/lesson-pages/{id}/preview`

The **draft** of one page in the public page shape, for **Vista previa**. Non-playable activities are left out and linked blocks are tagged exactly as on the public lesson, but `content` is the full admin content (answer keys included), so the client checks locally.

- **200** →
  ```json
  {
    "id": "uuid", "title": "…", "description": "…",
    "lessonId": "uuid", "lessonTitle": "…",
    "blocks": [ /* PageBlockResponse[] as in GET /lessons/{id}, admin content */ ]
  }
  ```
- **404** `LESSON_PAGE_NOT_FOUND`
- Non-admin → 401/403 (existing matcher)

## Changed responses

### `LessonPageAdminResponse` (`GET /admin/lessons/{id}/pages`, `GET`/`POST`/`PUT /admin/lesson-pages/{id}`, reorder, publish, discard)

The two new fields are `status` and `publishedAt`:

```json
{
  "id": "uuid", "lessonId": "uuid", "lessonKind": "REGULAR",
  "title": "draft title", "description": "draft description",
  "position": 1, "createdAt": "…", "updatedAt": "…",
  "status": "DRAFT | PUBLISHED | CHANGED",
  "publishedAt": "2026-12-06T10:00:00Z | null"
}
```

`POST /admin/lessons/{id}/pages` (create) now returns `status: "DRAFT"`, `publishedAt: null`.

### Draft mutations (status side effect only; shapes unchanged)

These now set the page to `CHANGED` when it was `PUBLISHED`:
- `PUT /admin/lesson-pages/{id}`
- `POST /admin/lesson-pages/{id}/blocks`
- `PUT /admin/lesson-page-blocks/{id}`
- `DELETE /admin/lesson-page-blocks/{id}`
- `PUT /admin/lesson-pages/{id}/blocks/layout`
- `POST /admin/lesson-page-blocks/{id}/ungroup`

Their response bodies are unchanged; the client updates the status locally.

## Public endpoints: same shapes, published data only

| Endpoint | Behaviour now |
|----------|---------------|
| `GET /api/v1/lessons/{id}` | `pages` lists only published pages (`published_at` not null), in lesson order, with their **published** title/description/blocks. `lesson.nextLessonId` skips lessons without a published page. A lesson with no published page returns `pages: []` ("no content yet"). |
| `POST /api/v1/lesson-page-blocks/{id}/check` | Evaluated against the **published** block and its published page. A block present only in a draft → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`. |
| `POST /api/v1/lesson-page-blocks/{id}/reveal` | Same rule as `check`. |
| `PUT /api/v1/me/progress/pages/{pageId}` | Never-published page → 404 `LESSON_PAGE_NOT_FOUND`. |
| `GET /api/v1/me/progress/courses/{id}`, `/units/{id}`, `/lessons/{id}` | `totalPages`/`completedPages`/`completedPageIds` count published pages only. |

## Admin image library

| Endpoint | Behaviour now |
|----------|---------------|
| `GET /admin/lesson-images` | `usageCount` counts distinct blocks across draft and published versions. |
| `DELETE /admin/lesson-images/{id}` | 409 `LESSON_IMAGE_IN_USE` also when only a published version uses it; the message lists places from both. |

## Front-end API (`front-end/src/lib/lessonPages.ts`)

```ts
export type LessonPageStatus = "DRAFT" | "PUBLISHED" | "CHANGED";
// AdminLessonPage gains: status: LessonPageStatus; publishedAt: string | null;
export const publishLessonPage = (id: string) => apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/publish`, { method: "POST" });
export const discardLessonPageChanges = (id: string) => apiCall<AdminLessonPage>(`/admin/lesson-pages/${id}/discard`, { method: "POST" });
export const getLessonPagePreview = (id: string) => apiCall<LessonPagePreview>(`/admin/lesson-pages/${id}/preview`);
```
