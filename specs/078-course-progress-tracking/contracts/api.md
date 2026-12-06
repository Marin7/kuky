# API Contract: Course Progress Tracking

All new endpoints sit under `/api/v1/me/progress`, which is covered by the existing `/api/v1/me/**` → `authenticated()` rule. The account is always the authenticated principal: no endpoint takes a user id. Errors use the usual `{"error","message"}` body.

| Situation | Status | `error` |
|-----------|--------|---------|
| Not signed in / session expired | 401 | `UNAUTHENTICATED` (existing entry point) |
| Unknown course | 404 | `COURSE_NOT_FOUND` |
| Unknown unit | 404 | `UNIT_NOT_FOUND` |
| Unknown lesson | 404 | `LESSON_NOT_FOUND` |
| Unknown page | 404 | `LESSON_PAGE_NOT_FOUND` |
| Malformed UUID in path | 404 | the matching `*_NOT_FOUND` (path ids are parsed leniently by this controller) |

---

## PUT `/api/v1/me/progress/pages/{pageId}`

Records that the signed-in account completed the page. **Idempotent**: calling it again changes nothing and returns the original `completedAt`. No request body.

**200**
```json
{ "pageId": "8f0c…", "completedAt": "2026-12-06T10:15:00Z" }
```

---

## GET `/api/v1/me/progress/courses/{courseId}`

Course header and unit cards. `units` lists **every** unit of the course in display order, including units with `totalPages: 0`.

**200**
```json
{
  "courseId": "a1",
  "completedPages": 9,
  "totalPages": 30,
  "units": [
    { "unitId": "3b1e…", "completedPages": 7, "totalPages": 12 },
    { "unitId": "77ac…", "completedPages": 2, "totalPages": 18 },
    { "unitId": "c0de…", "completedPages": 0, "totalPages": 0 }
  ]
}
```

---

## GET `/api/v1/me/progress/units/{unitId}`

Lesson cards on the unit page. `lessons` lists **every** lesson of the unit in display order, including lessons with `totalPages: 0`.

**200**
```json
{
  "unitId": "3b1e…",
  "completedPages": 7,
  "totalPages": 12,
  "lessons": [
    { "lessonId": "a9…", "completedPages": 5, "totalPages": 5 },
    { "lessonId": "b2…", "completedPages": 2, "totalPages": 7 }
  ]
}
```

---

## GET `/api/v1/me/progress/lessons/{lessonId}`

Page-number marks, the "Completada" mark and the post-save state inside a lesson. `completedPageIds` holds only pages that currently belong to the lesson, in page order.

**200**
```json
{ "lessonId": "a9…", "completedPageIds": ["p1…", "p3…"] }
```

---

## Changed: GET `/api/v1/lessons/{lessonId}` (public, unchanged access)

`lesson` gains one field:

| Field | Type | Meaning |
|-------|------|---------|
| `nextLessonId` | `string (UUID) \| null` | Next lesson of the same unit, by order, that has at least one page; `null` when none follows (→ **Continuar** leads to the unit page) |

Everything else in the response is unchanged. Existing clients ignore the new field.

## Unchanged

`GET /api/v1/courses[/{id}]`, `GET /api/v1/units/{id}/lessons` and the activity `check`/`reveal` endpoints do not change. Nothing about activity attempts is stored.
