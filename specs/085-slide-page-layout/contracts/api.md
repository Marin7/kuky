# API Contract: Slide Layout for Lesson Pages

Error body as everywhere: `{"error":"ERROR_CODE","message":"..."}`.

## NEW: `PUT /api/v1/admin/lesson-pages/{id}/presentation` (teacher only)

Sets the page's **draft** presentation.

**Request**

```json
{ "presentation": "SLIDE" }
```

- `presentation` is required and is one of `FLOW` or `SLIDE`.

**Response 200**: a `LessonPageAdminResponse` (the same shape as `GET /admin/lesson-pages/{id}`), with `presentation` set to the draft value and `status` updated.

**Errors**

| Status | Code | When |
|--------|------|------|
| 400 | `VALIDATION_ERROR` | `presentation` is missing, `null`, or not `FLOW`/`SLIDE` |
| 401 / 403 | — | not signed in / not ADMIN (`/api/v1/admin/**`) |
| 404 | `LESSON_PAGE_NOT_FOUND` | unknown page |
| 422 | `VALIDATION_ERROR` | `SLIDE` on the page of a theory lesson. The message is in Spanish: "Las lecciones de teoría no pueden mostrarse como diapositiva." |

**Effects**:

- Locks the lesson, then the page (the same order as other page edits).
- Stores the value, and sets `has_unpublished_changes` only if it differs from the stored draft.
- Visitors are unaffected until **Publicar**.

## CHANGED: page responses

Each response gains `presentation: "FLOW" | "SLIDE"`, which is always present:

| Response | Source |
|----------|--------|
| `GET /api/v1/lessons/{id}` → `pages[]` (`LessonPageResponse`) | **published** value |
| `GET /api/v1/admin/lesson-pages/{id}/preview` (`LessonPagePreviewResponse`) | draft value |
| `LessonPageAdminResponse` (get, list, create, update, vocabulary, presentation, publish, discard) | draft value |

`POST /admin/lesson-pages/{id}/publish` and `…/discard` now also copy the presentation (published ← draft and draft ← published).

## Unchanged

- Block endpoints, layout (`…/blocks/layout`), check/reveal, progress: the server doesn't know or care whether a page is shown as a slide.
- Activity answer secrecy: public paths still use `PageBlock.publicContent()` only.
