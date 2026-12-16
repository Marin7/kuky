# Research: Guest Course Progress Stored in the Browser

No `NEEDS CLARIFICATION` remained in the Technical Context; the items below record the design decisions taken while reading the spec-078 code (`progress` package, `lib/progress.ts`, the three routes).

## R1 — Where the public outline lives

- **Decision**: `GET /api/v1/courses/{courseId}/outline`, served by a new `PublicCourseOutlineController` in the `progress` package, backed by a new `ProgressRepository.publishedOutline(courseId)` query (same joins and order as `courseOutline`, without the `lesson_page_completions` join).
- **Rationale**: `SecurityConfig` already opens `GET /api/v1/courses/**`, so no security change; the URL sits next to the public course read (`GET /courses/{id}`), and keeping the query beside `courseOutline` in `ProgressRepository` keeps the two outlines' rules (published only, empty units/lessons left out, reading order) side by side, so they cannot drift unnoticed.
- **Alternatives**: making `/me/progress/courses/{id}/outline` public with optional auth (rejected: the spec forbids changing the own-account endpoints' meaning and it would mix a public and a private response); a nullable user id in the existing SQL (rejected: needs a typed NULL UUID parameter and makes the own-account query harder to read); putting it in the `courses` package (rejected: it needs lessons/pages knowledge the `courses` package does not have).

## R2 — Public outline shape

- **Decision**: structure only — `{courseId, courseName, units:[{unitId, title, lessons:[{lessonId, title, kind, pages:[{pageId, title}]}]}]}`; no counts, no `completed`.
- **Rationale**: FR-008 (no completion data). Counts are trivially derived in the browser; leaving them out avoids two sources of truth for "total pages".
- **Alternatives**: returning `totalPages` per unit/lesson (rejected: redundant).

## R3 — Bulk upload endpoint

- **Decision**: `PUT /api/v1/me/progress/pages` with `{"pageIds": ["…"]}` (1–1,000 strings, bean-validated `@NotNull @Size(max = 1000)`; an empty list is accepted and does nothing). Each string is parsed leniently; malformed ones are skipped. One statement: `INSERT INTO lesson_page_completions (user_id, lesson_page_id) SELECT :u, p.id FROM lesson_pages p WHERE p.id IN (:ids) AND p.published_at IS NOT NULL ON CONFLICT (user_id, lesson_page_id) DO NOTHING`. Response `200 {"recorded": n}` (rows actually inserted).
- **Rationale**: idempotent, insert-only and set-based, exactly like the single-page endpoint; unknown/unpublished ids fall out of the `SELECT` silently (FR-013); the account comes from `@AuthenticationPrincipal`; `/api/v1/me/**` is already `authenticated()`. Over 1,000 → bean validation → 400 `VALIDATION_ERROR`; a missing/unreadable body → 400 (spec 085 behaviour).
- **Alternatives**: sending `{pageId, completedAt}` pairs (rejected: client times are not trusted — spec Assumptions); one request per page (rejected: spec asks for one request); `POST` (rejected: PUT matches the single-page endpoint and the operation is idempotent).

## R4 — Browser storage format

- **Decision**: key `kuky.progress.v1`, value `{"pages": {"<pageId>": "<ISO-8601 first completion>"}}`. A tiny module `lib/guestProgressStore.ts` exposes `readGuestCompletions(): Map<string,string> | null` (`null` = storage unusable), `addGuestCompletion(pageId)` (keeps an existing timestamp; returns `false` on failure, never throws), `removeGuestCompletions(ids)` and `isGuestStorageUsable()` (probe: set + remove a test key inside `try`). Unparseable JSON, a wrong shape, non-UUID keys or non-string values are ignored (the entry reads as empty, or the bad entries are dropped); the next successful write rewrites a clean value.
- **Rationale**: FR-010/FR-012 — one versioned key, only ids and times, nothing personal; the version in the key lets a future format change ignore old data. All access is wrapped in `try/catch` because Safari private mode and disabled storage throw on access, and a full quota throws on `setItem`.
- **Alternatives**: IndexedDB (rejected: asynchronous and heavier for a few hundred ids); cookies (rejected: sent to the server on every request, size limits); an array of ids (rejected: an object map makes idempotent add and the "first time" rule trivial).

## R5 — One progress source for the routes

- **Decision**: a hook module `lib/useProgressSource.ts` with `useProgressSource()` returning `{mode, …}` where `mode` is `"unknown" | "account" | "guest" | "off"`:
  - `unknown` while `useSignedIn()` is unknown (or while a carry-over upload is in flight);
  - `account` when signed in (after the carry-over attempt);
  - `guest` when signed out and `isGuestStorageUsable()`;
  - `off` when signed out and storage is unusable (today's signed-out experience).
  On top of it, three route-level hooks return the same shapes the routes use today: `useCourseProgress(courseId)` → `CourseProgress | null`, `useUnitProgress(unitId, courseId)` → `UnitProgress | null`, `useLessonProgress(lessonId, courseId)` → `{completedIds, outline, markCompleted}`. In `account` mode they call the existing `lib/progress.ts` functions; in `guest` mode they fetch the public outline once per course and derive everything with pure functions in `lib/guestProgress.ts` (`deriveOutline`, `deriveCourseProgress`, `deriveUnitProgress`, `lessonCompletedIds`).
- **Rationale**: FR-017 — routes stop branching on `useSignedIn()` themselves; the guest arithmetic lives in one pure, easily reviewed module; derived results use the existing `CourseOutline`/`CourseProgress`/`UnitProgress` types so `CourseOutline`, `ProgressBar`, `UnitCardProgress`, `LessonCardProgress` and `PageNumberButton` need no changes.
- **Alternatives**: a React context provider at the root (rejected: only three routes need it and each already re-fetches per mount; a provider adds lifetime questions without benefit); duplicating guest logic per route (rejected by the spec).

## R6 — Units and lessons without published pages in guest counts

- **Decision**: the public outline leaves empty units/lessons out, but the server's course/unit progress lists them with `totalPages: 0` (cards show "no content yet"). `deriveCourseProgress(outline, unitIds)` and `deriveUnitProgress(outline, unitId, lessonIds)` take the route's own unit/lesson id list (already loaded by the route: `course.units`, unit `lessons`) and emit `{0, 0}` entries for the missing ones, in the route's order.
- **Rationale**: SC-001 (guest and account views identical), with no extra endpoint.
- **Alternatives**: including empty units/lessons in the public outline (rejected: FR-008 says to leave them out, matching the own-account outline used by the outline component).

## R7 — When and how the carry-over runs

- **Decision**: `carryOverGuestProgress(): Promise<void>` in `lib/guestProgressSync.ts`, de-duplicated with a module-level in-flight promise. It reads the store; if empty or unusable it resolves at once; otherwise it sorts by timestamp descending, takes the first 1,000 ids, calls the bulk endpoint and, on success, removes **every id it read** (including any dropped over the limit) — never ids added after the read. Failures (network, 401, 5xx) are swallowed and leave the store untouched. The request is aborted after 5 s; a timeout counts as a failure, so a slow or hanging server delays signed-in progress by at most that long and never blocks it. It is called (a) by `useProgressSource()` whenever the state becomes signed-in, which holds `mode` at `unknown` until it settles, so the account's progress is read afterwards (FR-014, US3-7); and (b) fire-and-forget from `handleSignedIn`/`handleAuthSuccess` in `routes/cuenta.tsx` (after sign-in, activation, registration). No UI is shown (clarification).
- **Rationale**: covers every route into a signed-in state (all sign-ins go through `/cuenta`; any later page load retries), keeps the browser copy on failure (FR-015) and avoids losing completions added in another tab during the upload.
- **Alternatives**: clearing the whole key after success (rejected: could drop a completion written by a guest tab mid-upload — rare but free to avoid); uploading only on `/cuenta` (rejected: no retry on later loads).

## R8 — Guest Continuar and the bottom bar

- **Decision**: in `lecciones.$lessonId.tsx` the existing signed-in branch becomes "tracking" (`mode === "account" || mode === "guest"`): `PageCompletionProvider`/`PageCheckProvider` enabled, `PageContinueBar`, `CourseOutline`, completed marks. The `off` branch is today's `signedOut` branch unchanged (and `SignInToSaveNote` unchanged); `unknown` is today's `unknown` branch. In guest mode `markCompleted` writes the store and **never rejects** (a failed write just doesn't mark the page), so `PageContinueBar` always moves on (FR-012). Guests get a new `GuestProgressNote` ("Tu progreso se guarda solo en este navegador. Inicia sesión para conservarlo en cualquier dispositivo." + link to `/cuenta?volver=<current path>`) as a small line inside the bottom bar, under the button row, on regular and slide pages. New i18n key `lessonView.guestProgressNote` (+ reuse `signInLink`) in `es.ts`, `en.ts`, `ro.ts`.
- **Rationale**: one branch for both tracked modes keeps signed-in behaviour byte-for-byte the same (FR-018); the note inside the bar keeps slide pages' screen-tall layout intact.
- **Alternatives**: keeping the note below the page as today (rejected: slide pages need it in the bar; one placement for both is simpler).

## R9 — Cross-tab freshness

- **Decision**: no `storage` event listener; guest counts are read on each route mount/lesson change and after `markCompleted` in the same tab.
- **Rationale**: the spec only requires the next page load to reflect other tabs; YAGNI (constitution I).
