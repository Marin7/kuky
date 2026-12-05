# API Contract: Lesson Page Images

Errors use the standard `{"error":"CODE","message":"..."}` body.

## Public

### `GET /api/v1/lesson-images/{id}/content?v={version}` (no authentication; new matcher in `SecurityConfig`)

Returns the raw image. Headers: `Content-Type` (stored, sniffed type), `X-Content-Type-Options: nosniff`, `Content-Disposition: inline`, `Cache-Control: public, max-age=31536000, immutable`, `ETag: "{id}-{version}"`; honours `If-None-Match` → `304`. `v` is optional and ignored by the server (cache-busting only). Unknown id → `404 LESSON_IMAGE_NOT_FOUND`.

### `GET /api/v1/lessons/{lessonId}` (changed, additive)

A page's `blocks` may now contain:

```json
{ "id": "uuid", "type": "IMAGE",
  "content": { "imageId": "uuid", "version": 3, "alt": "Una bandera de España", "caption": "" } }
```

Front-end builds the `<img src>` as `{API}/api/v1/lesson-images/{imageId}/content?v={version}`. `TEXT` blocks unchanged.

## Teacher-only (`/api/v1/admin/**`, ADMIN)

`LessonImageResponse`: `{id, fileName, contentType, byteSize, version, usageCount, createdAt, updatedAt}` (no bytes).

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `GET /api/v1/admin/lesson-images?page=N` | — | `200 {items: LessonImageResponse[], page, pageSize: 24, total}` | newest first; bad/out-of-range `page` clamped, never 400 |
| `POST /api/v1/admin/lesson-images` | multipart `file` | `201 LessonImageResponse` | `422 INVALID_LESSON_IMAGE` for empty file, type not JPEG/PNG/WebP/GIF (by content), or > 5 MB (message states the limit); nothing stored on failure |
| `PUT /api/v1/admin/lesson-images/{id}/file` | multipart `file` | `200 LessonImageResponse` | replaces bytes, `version + 1`; same validation; `404 LESSON_IMAGE_NOT_FOUND` |
| `DELETE /api/v1/admin/lesson-images/{id}` | — | `204` | `409 LESSON_IMAGE_IN_USE` while any block references it (message names up to 5 places, "lesson › page"); `404 LESSON_IMAGE_NOT_FOUND` |

### Blocks (existing endpoints from 062, extended)

| Endpoint | Body | Result | Notes |
|----------|------|--------|-------|
| `POST /api/v1/admin/lesson-pages/{pageId}/blocks` | `{type:"IMAGE", imageId, content:{alt, caption}}` | `201 PageBlockAdminResponse` | appended last; `404 LESSON_IMAGE_NOT_FOUND`; `409 LESSON_PAGE_BLOCK_LIMIT_REACHED` (shared 30) ; alt/caption > 200 → `422 VALIDATION_ERROR` |
| `PUT /api/v1/admin/lesson-page-blocks/{id}` | `{content:{alt, caption}, imageId?}` | `200 PageBlockAdminResponse` | `imageId` present on an IMAGE block swaps its picture; on a TEXT block it is rejected `422`; type cannot change |
| reorder, delete, list | unchanged | | image blocks behave like text blocks; delete leaves the library image |

`PageBlockAdminResponse` for IMAGE: `content: {imageId, version, alt, caption}` plus the existing fields. `TEXT` requests keep working without `imageId`; for `TEXT`, an `imageId` is rejected `422`.

Unauthenticated → 401, non-admin → 403 (existing `/api/v1/admin/**` rule).

## Front-end

No new routes. The builder at `/panel/paginas/{pageId}` gains **Añadir imagen** (opens the library dialog) and image rows with **Editar** (alt/caption, change image) / move / delete.
