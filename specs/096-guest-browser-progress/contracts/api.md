# API Contract: Guest Course Progress

Two new endpoints. Nothing about the existing spec-078 endpoints changes. Errors use the usual `{"error","message"}` body.

---

## GET `/api/v1/courses/{courseId}/outline` — public

Covered by the existing `GET /api/v1/courses/**` → `permitAll()` rule. Same content and order as the own-account outline (`GET /api/v1/me/progress/courses/{id}/outline`) **without** any completion data or counts: published pages only (published title), reading order unit → lesson → page, units and lessons without published pages left out. Identical for every caller, signed in or not.

**200**
```json
{
  "courseId": "a1",
  "courseName": "A1",
  "units": [
    {
      "unitId": "3b1e…",
      "title": "Saludos",
      "lessons": [
        {
          "lessonId": "a9…",
          "title": "Hola y adiós",
          "kind": "REGULAR",
          "pages": [
            { "pageId": "8f0c…", "title": "Página 1" },
            { "pageId": "91d2…", "title": "Página 2" }
          ]
        }
      ]
    }
  ]
}
```

| Situation | Status | `error` |
|-----------|--------|---------|
| Unknown course | 404 | `COURSE_NOT_FOUND` |

A course with no published pages answers `200` with `"units": []`.

---

## PUT `/api/v1/me/progress/pages` — own account

Covered by the existing `/api/v1/me/**` → `authenticated()` rule. Adds every listed page to the signed-in account's completions. **Idempotent and insert-only**: pages already completed keep their original `completedAt`; new ones get the server's time. Ids that are malformed, unknown or of never-published pages are **skipped silently**. The account is the authenticated principal; there is no user id anywhere.

**Request**
```json
{ "pageIds": ["8f0c…", "91d2…", "not-a-uuid"] }
```

- `pageIds`: required array of strings, at most **1,000** entries; duplicates allowed (counted once); an empty array is valid and records nothing.

**200**
```json
{ "recorded": 2 }
```

- `recorded`: number of completions newly created by this request (0 when everything was already completed or skipped).

| Situation | Status | `error` |
|-----------|--------|---------|
| Not signed in / session expired | 401 | `UNAUTHENTICATED` (existing entry point) |
| `pageIds` missing or null, or more than 1,000 entries | 400 | `VALIDATION_ERROR` (bean validation) |
| Malformed / unreadable JSON body | 400 | `VALIDATION_ERROR` (spec 085) |

The existing `PUT /api/v1/me/progress/pages/{pageId}` is a different route and keeps its behaviour.

---

## Browser storage contract

Key `kuky.progress.v1`, value `{"pages": {"<pageId>": "<ISO-8601>"}}` — see [data-model.md](../data-model.md). Read and written only in the browser.
