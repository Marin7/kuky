# Contract: Activity import API

All endpoints are under `/api/v1/admin/**`, so they are **ADMIN only** (`SecurityConfig`). Cookies use `credentials: 'include'` as usual.

## POST `/api/v1/admin/lesson-pages/{pageId}/activity-import?dryRun=true`

Checks a document and writes nothing.

Request:
```json
{ "text": "<the pasted text, ≤ 200000 characters>" }
```

Response `200`:
```json
{
  "problems": [ { "path": "pairs[1][1]", "message": "«r9» no es un bloque del documento." } ],
  "blockCount": 9
}
```
- An empty `problems` list means the document is valid.
- `blockCount` is the number of rows the import would create (activity block and group titles included); it is `0` when the document could not be read.
- Page-level refusals are reported as problems with path `$`: a theory lesson page, or more blocks than the page has room for.
- `404 LESSON_PAGE_NOT_FOUND` for an unknown page. `400 VALIDATION_ERROR` when `text` is missing, blank, or longer than 200,000 characters.

## POST `/api/v1/admin/lesson-pages/{pageId}/activity-import`

Imports a document: everything is created in one transaction, or nothing is.

Request: the same `{ "text": … }`.

Response `201`: `PageBlockAdminResponse[]`, the page's top-level blocks after the import, in the same shape as `GET /admin/lesson-pages/{id}/blocks`.

Errors:
| Status | Body | When |
|--------|------|------|
| 422 | `{"error":"ACTIVITY_IMPORT_INVALID","message":"<first problem>","problems":[{path,message}…]}` | The document is invalid (same list as the dry run would return) |
| 422 | `{"error":"VALIDATION_ERROR",…}` | Theory lesson page |
| 409 | `{"error":"LESSON_PAGE_BLOCK_LIMIT_REACHED",…}` | The page would exceed 100 blocks |
| 404 | `LESSON_PAGE_NOT_FOUND` | Unknown page |
| 400 | `VALIDATION_ERROR` | `text` missing, blank or too long |

Side effects:
- The page's draft is marked changed (**Cambios sin publicar**, or still **Borrador**). Nothing is published.
- The new blocks come after all existing top-level rows; existing blocks do not move.

## GET `/api/v1/admin/activity-import/instructions`

Response `200 text/plain; charset=UTF-8`: the complete instructions for Claude. They contain:
- the format description, with the limits filled in from the server's constants;
- the rules per kind;
- the eight example documents;
- a reminder to answer with **only** the JSON of one activity.

## Error code registry

Add `ACTIVITY_IMPORT_INVALID` (422) to the project's error-code list next to `VALIDATION_ERROR`.
