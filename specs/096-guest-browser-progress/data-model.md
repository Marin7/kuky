# Data Model: Guest Course Progress Stored in the Browser

No database change and no migration. The server-side `lesson_page_completions` table (spec 078, V57) is reused unchanged; the only new persisted data lives in the visitor's browser.

## Browser: guest progress record

| Item | Value |
|------|-------|
| Storage | `window.localStorage` |
| Key | `kuky.progress.v1` |
| Value | JSON `{"pages": {"<pageId>": "<ISO-8601 instant>"}}` |

**Fields**

- `pages` — object map, page id → first time the page was completed in this browser (`new Date().toISOString()`).

**Validation on read** (`readGuestCompletions`)

- Storage access throws → result `null` (storage unusable → mode `off`).
- Missing key → empty map.
- Unparseable JSON or `pages` not an object → empty map (overwritten by the next successful write).
- Entries whose key is not a UUID or whose value is not a string → dropped.

**Rules**

- Add is idempotent: an existing entry keeps its timestamp (first completion).
- Entries are never removed by the guest's actions; they are removed only after a successful carry-over (exactly the ids that were read for that upload).
- Ids of pages later deleted or unpublished stay stored but are ignored in every count (they never match the public outline).
- Nothing else is stored; no account, email or answer data.

**State transitions**

```text
(absent) --Continuar as guest--> {page: t1}
{…}      --Continuar on a stored page--> unchanged
{A,B,C}  --signed in, upload OK-->  {} (or only ids added during the upload)
{A,B,C}  --signed in, upload fails--> unchanged (retried on the next signed-in load)
```

## Server: page completion (existing, unchanged)

`lesson_page_completions(user_id, lesson_page_id, completed_at)`, PK `(user_id, lesson_page_id)`, both FKs `ON DELETE CASCADE`. The bulk upload inserts with `ON CONFLICT DO NOTHING`, so existing rows keep their `completed_at`; new rows get the server's `now()` default. Only pages with `published_at IS NOT NULL` are inserted.

## Public course outline (read model, not stored)

```text
PublicCourseOutline
  courseId: string
  courseName: string
  units: PublicUnitOutline[]            (reading order; units without published pages omitted)

PublicUnitOutline
  unitId: UUID, title: string
  lessons: PublicLessonOutline[]        (lessons without published pages omitted)

PublicLessonOutline
  lessonId: UUID, title: string, kind: "REGULAR" | "THEORY"
  pages: { pageId: UUID, title: string }[]   (published pages, published title, page order)
```

Java: `PublicCourseOutlineResponse` (nested records). TypeScript: `PublicCourseOutline` in `lib/progress.ts`.

## Derived in the browser (guest mode)

Pure functions in `lib/guestProgress.ts`, given the public outline and the set of stored page ids `S`:

| Function | Result type (existing) | Rule |
|----------|------------------------|------|
| `deriveOutline(outline, S)` | `CourseOutline` | each page `completed = S.has(pageId)`; lesson/unit/course `completedPages`/`totalPages` summed from pages |
| `deriveCourseProgress(outline, S, unitIds)` | `CourseProgress` | one entry per id in `unitIds` (route order); unit absent from outline → `{0, 0}` |
| `deriveUnitProgress(outline, S, unitId, lessonIds)` | `UnitProgress` | one entry per id in `lessonIds`; lesson absent → `{0, 0}` |
| (lesson page) | `Set<string>` | the stored ids themselves; the lesson page only looks up its own (published) pages in it |

Course totals for `deriveCourseProgress` are the sums over its entries, so they equal the server's.

## Progress source mode (front-end state)

| Mode | When | Lesson page | Course / unit pages |
|------|------|-------------|---------------------|
| `unknown` | auth not yet known, or carry-over in flight | today's "unknown" rendering | no progress |
| `account` | signed in | spec 078 (server) | server progress |
| `guest` | signed out, storage usable | spec 078 flow, browser storage, guest note | derived guest progress |
| `off` | signed out, storage unusable | today's signed-out rendering and note | no progress |
