# API Contract: Page Vocabulary Cards

Error body as everywhere: `{"error":"ERROR_CODE","message":"..."}`.

## NEW — `PUT /api/v1/admin/lesson-pages/{id}/vocabulary` (teacher only)

Replaces the page's **draft** vocabulary list with the full list sent.

**Request**

```json
{
  "words": [
    { "id": "6f1c…", "es": "el pasillo", "ro": "hol", "en": "hallway" },
    { "es": "la cocina", "ro": "bucătărie", "en": "" }
  ]
}
```

- `words` is required and must be an array; 0 words empties the list.
- `id` is optional. It is kept when it is a valid UUID not repeated in the request; otherwise a new one is assigned.
- `ro` and `en` may be omitted, `null` or `""` (meaning no translation).

**Response 200**: `LessonPageAdminResponse` (as `GET /admin/lesson-pages/{id}`), with `vocabulary` holding the normalized draft list (ids filled in) and `status` updated.

**Errors**

| Status | Code | When |
|--------|------|------|
| 400 | `VALIDATION_ERROR` | `words` missing or not an array |
| 401 / 403 | — | not signed in / not ADMIN (`/api/v1/admin/**`) |
| 404 | `LESSON_PAGE_NOT_FOUND` | unknown page |
| 422 | `VALIDATION_ERROR` | more than 20 words; `es` empty or > 60; `ro`/`en` > 60; neither `ro` nor `en`; duplicate `es` (case-insensitive) — message is Spanish and names the word or position |

**Effects**: takes the page lock, stores the list and sets `has_unpublished_changes` only if the normalized list differs from the stored draft. Visitors are unaffected until **Publicar**.

## CHANGED — page responses

Every page response swaps `translations` for `vocabulary: VocabularyWord[]`, always present (`[]` when there are none):

| Response | Source of `vocabulary` |
|----------|------------------------|
| `GET /api/v1/lessons/{id}` → `pages[]` (`LessonPageResponse`) | published list |
| `GET /api/v1/admin/lesson-pages/{id}/preview` (`LessonPagePreviewResponse`) | draft list |
| Admin `LessonPageAdminResponse`: get, list, create, update, publish, discard, vocabulary | draft list |

`VocabularyWord` = `{ "id": string, "es": string, "ro": string, "en": string }` (`""` = no translation in that language).

`POST /admin/lesson-pages/{id}/publish` and `…/discard` now also copy the vocabulary (published ← draft / draft ← published).

## REMOVED (spec 082)

| Where | Removed |
|-------|---------|
| `PUT /admin/lesson-pages/{id}` request | `translations` (ignored if still sent) |
| Block create/update request `content` | `translations` key (ignored — content normalizers whitelist keys) |
| Page/block responses (public, preview, admin) | `translations` |
| `POST /lesson-page-blocks/{id}/check`, `…/reveal` responses | `explanationTranslations` |

Unchanged: activity answer secrecy — public paths still use `PageBlock.publicContent()` only.
