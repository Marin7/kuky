---
description: "Task list for guest course progress stored in the browser"
---

# Tasks: Guest Course Progress Stored in the Browser

**Input**: Design documents from `specs/096-guest-browser-progress/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Back-end integration tests are included for the two new endpoints (plan.md and quickstart.md call for them; the project covers every endpoint in `ProgressIntegrationTest`). The front-end has no unit-test runner; it is verified with lint, build and the browser scenarios in quickstart.md.

**Organization**: Tasks are grouped by user story so each can be implemented and checked on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: user story from spec.md (US1–US4)
- Paths are relative to the repository root (`back-end/`, `front-end/`)

---

## Phase 1: Setup

**Purpose**: Nothing to install or configure — no new dependency, no migration, `SecurityConfig` already opens `GET /api/v1/courses/**` and protects `/api/v1/me/**`.

- [X] T001 Confirm on branch `096-guest-browser-progress` that `back-end/src/main/java/com/kuky/backend/config/SecurityConfig.java` permits `GET /api/v1/courses/**` and requires authentication for `/api/v1/me/**` (no change expected; if not, stop and revisit research R1/R3)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The public outline, the browser store and the shared progress source. Every story depends on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete, except the US3 back-end tasks T021–T025, which depend only on Phase 1.

### Back-end: public course outline (contracts/api.md, research R1/R2)

- [X] T002 [P] Create `PublicCourseOutlineResponse` record (`courseId`, `courseName`, `units:[{unitId, title, lessons:[{lessonId, title, kind, pages:[{pageId, title}]}]}]`, no counts/completed) in `back-end/src/main/java/com/kuky/backend/progress/dto/PublicCourseOutlineResponse.java`
- [X] T003 Add `publishedOutline(String courseId)` to `back-end/src/main/java/com/kuky/backend/progress/repository/ProgressRepository.java`: same joins, `published_at IS NOT NULL` filter, `published_title` and `ORDER BY un.display_order, l.display_order, p.display_order` as `courseOutline`, without the `lesson_page_completions` join; return a new `PublishedOutlineRow(unitId, unitTitle, lessonId, lessonTitle, lessonKind, pageId, pageTitle)` record
- [X] T004 Add `publicCourseOutline(String courseId)` to `back-end/src/main/java/com/kuky/backend/progress/service/ProgressService.java` (`@Transactional(readOnly = true)`; unknown/null course → `CourseNotFoundException`; group rows with insertion-ordered maps exactly like `courseOutline`)
- [X] T005 Create `PublicCourseOutlineController` (`@RestController`, `@GetMapping("/api/v1/courses/{courseId}/outline")`, no principal; javadoc: public, structure only, spec 096) in `back-end/src/main/java/com/kuky/backend/progress/controller/PublicCourseOutlineController.java`
- [X] T006 Add integration tests to `back-end/src/test/java/com/kuky/backend/progress/ProgressIntegrationTest.java`: signed-out `GET /api/v1/courses/{id}/outline` → 200 in reading order with published pages only (published title), never-published pages, empty lessons and empty units omitted, no `completed`/count fields; same body when signed in with completions; unknown course → 404 `COURSE_NOT_FOUND`; course with no published pages → `units: []`

### Front-end: API, store, derivations, progress source (research R4–R6)

- [X] T007 [P] Add to `front-end/src/lib/progress.ts`: types `PublicCourseOutline`/`PublicUnitOutline`/`PublicLessonOutline`/`PublicOutlinePage` and `getPublicCourseOutline(courseId)` calling `${API_ORIGIN}/api/v1/courses/${courseId}/outline` (with `credentials: "include"`, throwing `ProgressError` like `call`); keep every existing export unchanged
- [X] T008 [P] Create `front-end/src/lib/guestProgressStore.ts` (key `kuky.progress.v1`, value `{"pages": {id: iso}}`): `isGuestStorageUsable()` (set+remove a probe key in `try`), `readGuestCompletions(): Map<string,string> | null` (`null` when access throws; empty map for missing/unparseable/wrong-shape value; drops non-UUID keys and non-string values), `addGuestCompletion(pageId): boolean` (keeps an existing timestamp, `false` on any failure, never throws), `removeGuestCompletions(ids: Iterable<string>)` (re-reads, deletes those ids, writes back or removes the key when empty; never throws). Browser-only: every function returns safely when `typeof window === "undefined"`
- [X] T009 [P] Create pure `front-end/src/lib/guestProgress.ts` (data-model "Derived in the browser"): `deriveOutline(outline, completed: ReadonlySet<string>): CourseOutline`, `deriveCourseProgress(outline, completed, unitIds: string[]): CourseProgress` (missing unit → `{0,0}`, course totals = sums), `deriveUnitProgress(outline, completed, unitId, lessonIds: string[]): UnitProgress` (missing lesson → `{0,0}`), `lessonCompletedIds(outline, completed, lessonId): Set<string>` — only page ids present in the outline ever count
- [X] T010 Create `front-end/src/lib/useProgressSource.ts`: `type ProgressMode = "unknown" | "account" | "guest" | "off"` and `useProgressSource(): ProgressMode` built on `useSignedIn()` — signed out → `guest` if `isGuestStorageUsable()` else `off`, checked in `useEffect`. The hook returns `unknown` until **both** the sign-in check and the storage check have finished, so the signed-out layout never shows briefly before the guest layout (FR-011); signed in → `account` (Phase 5 adds the carry-over wait). Also `useGuestCompletions()` returning the current stored id set plus a `refresh()` (re-read after a write), read only in effects
- [X] T011 In `front-end/src/lib/useProgressSource.ts` add `useCourseProgress(courseId, unitIds)` → `CourseProgress | null` (`account`: `getCourseProgress`; `guest`: `getPublicCourseOutline` + `deriveCourseProgress`; `unknown`/`off`: `null`; errors → `null`, the page still works), `useUnitProgress(unitId, courseId, lessonIds)` → `UnitProgress | null` (same pattern with `getUnitProgress` / `deriveUnitProgress`), and `useLessonProgress(lessonId, courseId)` → `{ completedIds: ReadonlySet<string>, outline: CourseOutline | null, markCompleted(pageId): Promise<void> }` (`account`: today's `getLessonProgress` + `getCourseOutline` + `markPageCompleted`, outline refetched per lesson change, errors from `markPageCompleted` still thrown so `ContinueBar` keeps its 401/error handling; `guest`: public outline fetched once per course, `completedIds`/`outline` derived from the store, `markCompleted` calls `addGuestCompletion`, re-derives, and never rejects). Reset state on id change with alive-guards as the routes do today

**Checkpoint**: `./gradlew test --tests '*ProgressIntegrationTest*'` green; `npm run lint && npm run build` green; routes not yet switched.

---

## Phase 3: User Story 1 - A guest completes lesson pages with "Continuar" (Priority: P1) 🎯 MVP

**Goal**: Signed-out visitors (storage usable) get Comprobar/Continuar gating, "Completada", page-number checks and the course outline, recorded in the browser; the guest note.

**Independent Test**: quickstart.md scenarios 1, 2 and 6.

- [X] T012 [P] [US1] Add `lessonView.guestProgressNote` ("Tu progreso se guarda solo en este navegador. Inicia sesión para conservarlo en cualquier dispositivo." / English / Romanian equivalents) to `front-end/src/i18n/locales/es.ts`, `front-end/src/i18n/locales/en.ts` and `front-end/src/i18n/locales/ro.ts`
- [X] T013 [P] [US1] Create `front-end/src/components/lessons/GuestProgressNote.tsx`: small muted line with `t("lessonView.guestProgressNote")` and a `Link` (`t("lessonView.signInLink")`) to `/cuenta` with `search={{ volver: <current pathname + search> }}` (same pattern as `components/games/GamesSignInGate.tsx`); optional `className`
- [X] T014 [US1] In `front-end/src/routes/lecciones.$lessonId.tsx` replace the local `getLessonProgress`/`getCourseOutline` effects and `markPageCompleted` call with `useProgressSource()` + `useLessonProgress(lessonId, courseId)`; `continueFrom` awaits `markCompleted(p.id)` then navigates as today (the course outline merges `completedIds` as today)
- [X] T015 [US1] In `front-end/src/routes/lecciones.$lessonId.tsx` switch every branch from `signedIn` to the mode: `tracked = mode === "account" || mode === "guest"` replaces `signedIn === "signedIn"` (bottom bar with `PageContinueBar`, `CourseOutline`, completed marks, `PageCompletionProvider`/`PageCheckProvider enabled={mode !== "off"}`); `mode === "unknown"` keeps today's unknown rendering; `mode === "off"` keeps today's signed-out rendering byte-for-byte (including `SignInToSaveNote`); pass the mode (not `signedIn`) to `useSlideFit`'s dependency list
- [X] T016 [US1] In `front-end/src/routes/lecciones.$lessonId.tsx` render `GuestProgressNote` for `mode === "guest"` inside the `BottomBar`, under the button row, on both regular and slide pages (keep the slide bar's single-screen layout; theory lessons included)
- [ ] T017 [US1] Verify in the browser (quickstart scenarios 1, 2, 6): guest gating, Continuar navigation (next page → next lesson → unit page), "Completada" and checks after reload, outline at ≥1280px, signed-in unchanged and writes nothing to local storage; also open `/panel/vista-previa/{pageId}` and `/panel/paginas/{pageId}` signed in as the teacher and confirm in dev tools that `kuky.progress.v1` is not written; `npm run lint && npm run build`

**Checkpoint**: Guest lesson flow works end to end; signed-in flow unchanged.

---

## Phase 4: User Story 2 - A guest sees progress on the course and unit pages (Priority: P1)

**Goal**: `/cursos/{id}` and `/unidades/{id}` show guest bars and counts identical to signed-in ones.

**Independent Test**: quickstart.md scenario 3.

- [X] T018 [P] [US2] In `front-end/src/routes/cursos_.$courseId.tsx` replace the `useSignedIn`/`getCourseProgress` effect with `useCourseProgress(courseId, course.units.map(u => u.id))`; header bar and `UnitCardProgress` unchanged
- [X] T019 [P] [US2] In `front-end/src/routes/unidades.$unitId.tsx` replace the `useSignedIn`/`getUnitProgress` effect with `useUnitProgress(unitId, data?.unit.courseId, data?.lessons.map(l => l.id))` (hook waits until both are known); `LessonCardProgress` unchanged
- [X] T020 [US2] Verify in the browser (quickstart scenario 3): guest counts equal a signed-in account with the same completions; empty units/lessons show "no content yet"; unpublishing/deleting a completed page lowers counts; signed-in pages unchanged

**Checkpoint**: US1 + US2 = full guest experience (MVP).

---

## Phase 5: User Story 3 - Guest progress is carried into the account (Priority: P2)

**Goal**: On sign-in/registration (and any later signed-in load) stored completions are uploaded once, silently, then removed locally; failures keep them.

**Independent Test**: quickstart.md scenarios 4 and 5.

### Back-end bulk upload (contracts/api.md, research R3)

- [X] T021 [P] [US3] Create `BulkCompletionRequest(@NotNull @Size(max = 1000) List<String> pageIds)` and `BulkCompletionResponse(int recorded)` records in `back-end/src/main/java/com/kuky/backend/progress/dto/`
- [X] T022 [US3] Add `markCompletedBulk(UUID userId, Collection<UUID> pageIds): int` to `back-end/src/main/java/com/kuky/backend/progress/repository/ProgressRepository.java`: `INSERT INTO lesson_page_completions (user_id, lesson_page_id) SELECT :u, p.id FROM lesson_pages p WHERE p.id IN (:ids) AND p.published_at IS NOT NULL ON CONFLICT (user_id, lesson_page_id) DO NOTHING`, returning the update count; return 0 without a query for an empty collection
- [X] T023 [US3] Add `markCompletedBulk(String email, List<String> rawIds)` to `back-end/src/main/java/com/kuky/backend/progress/service/ProgressService.java` (`@Transactional`; parse each id with the existing lenient `parse`, drop nulls, de-duplicate; `userId(email)`; returns `BulkCompletionResponse`)
- [X] T024 [US3] Add `@PutMapping("/pages")` taking `@Valid @RequestBody BulkCompletionRequest` and `@AuthenticationPrincipal String email` to `back-end/src/main/java/com/kuky/backend/progress/controller/ProgressController.java` (javadoc: own account only, idempotent, insert-only, skips unknown/unpublished ids)
- [X] T025 [US3] Add integration tests to `back-end/src/test/java/com/kuky/backend/progress/ProgressIntegrationTest.java`: mixed new / already-completed (its `completed_at` unchanged) / unknown / malformed / never-published / duplicate ids → only valid new pages recorded and `recorded` matches; repeating → `recorded: 0`; empty list → 200 `recorded: 0`; 1,001 ids → 400 `VALIDATION_ERROR`; missing `pageIds` and unreadable body → 400; signed out → 401; another account's progress untouched; `PUT /pages/{id}` still works

### Front-end carry-over (research R7)

- [X] T026 [P] [US3] Add `markPagesCompleted(pageIds: string[])` → `{ recorded: number }` (`PUT /pages` with JSON body and `Content-Type: application/json`) to `front-end/src/lib/progress.ts`
- [X] T027 [US3] Create `front-end/src/lib/guestProgressSync.ts` with `carryOverGuestProgress(): Promise<void>`: module-level in-flight promise de-duplication; read the store (`null`/empty → resolve); sort entries by timestamp descending, send the first 1,000 ids with `markPagesCompleted`; on success `removeGuestCompletions(<every id that was read>)`; on any failure **or after 5 seconds without an answer** (an `AbortController` timeout) resolve without touching the store; never rejects; no UI. A late success after the timeout is ignored, and the ids stay stored for the next attempt; re-sending them is harmless because the upload skips pages already completed
- [X] T028 [US3] In `front-end/src/lib/useProgressSource.ts` make the signed-in path await `carryOverGuestProgress()` while reporting `unknown`, then `account`, so the first account reads include the uploaded pages (FR-014, US3-7). Because T027 resolves within about 5 s, the progress state never stays "unknown" longer than that while signed in.
- [X] T029 [US3] In `front-end/src/routes/cuenta.tsx` call `void carryOverGuestProgress()` in `handleSignedIn` and `handleAuthSuccess` once `getMe()` resolves (sign-in, activation, registration); no message shown
- [X] T030 [US3] Verify in the browser (quickstart scenarios 4, 5): one bulk request after registration/sign-in, key emptied, counts include the pages, no message; blocked request keeps the key and a later signed-in load uploads it; signing out shows an empty guest view

**Checkpoint**: Guest progress survives into accounts.

---

## Phase 6: User Story 4 - Browsers without usable storage keep today's behaviour (Priority: P3)

**Goal**: `off` mode and corrupt data never break anything.

**Independent Test**: quickstart.md scenarios 7 and 8.

- [X] T031 [US4] Review `front-end/src/lib/guestProgressStore.ts`, `front-end/src/lib/useProgressSource.ts` and `front-end/src/lib/guestProgressSync.ts` so every storage access sits inside `try/catch` and a storage error yields `off` (no progress) or a silently unrecorded page, never an exception or console error; a failed `addGuestCompletion` during Continuar still navigates
- [X] T032 [US4] Verify in the browser (quickstart scenarios 7, 8): storage blocked → today's signed-out lesson page, note and course/unit pages, no console errors; `kuky.progress.v1 = "nonsense"` → guest with no progress, next Continuar writes a valid value

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T033 [P] Update `CLAUDE.md`: add a **Guest progress** bullet under Key implementation notes (key `kuky.progress.v1`, modes, public outline `GET /api/v1/courses/{id}/outline`, bulk `PUT /api/v1/me/progress/pages` ≤ 1,000, silent carry-over before account reads, shared-computer trade-off; spec 096) and extend the **Course progress** note and the `/cursos/{id}`, `/unidades/{id}`, `/lecciones/{id}` rows of Current pages to say signed-out visitors get the same progress stored in their browser
- [X] T034 [P] Remove now-unused imports/code (`useSignedIn` in the three routes if unused, old effects) in `front-end/src/routes/lecciones.$lessonId.tsx`, `front-end/src/routes/unidades.$unitId.tsx`, `front-end/src/routes/cursos_.$courseId.tsx`
- [X] T035 Run `cd back-end && ./gradlew test` and `cd front-end && npm run lint && npm run format && npm run build`; re-run quickstart scenario 6 (signed-in unchanged)

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → stories.** Phase 2 blocks everything.
- **US1 (Phase 3)** and **US2 (Phase 4)** depend only on Phase 2 and touch different routes — can run in parallel.
- **US3 (Phase 5)**: back-end T021–T025 depend only on Phase 1 and can start alongside Phase 2; front-end T026–T029 need T008/T010; verification T030 needs US1 (to create guest completions).
- **US4 (Phase 6)** after US1 and US3 (it reviews their storage paths).
- **Polish** last.

Within phases: T002 → T003 → T004 → T005 → T006; T007/T008/T009 in parallel → T010 → T011; T014 → T015 → T016 → T017 (same file); T021 → T022 → T023 → T024 → T025; T026 + T027 → T028 → T029 → T030.

## Parallel Examples

```text
Phase 2:  T002 (DTO)  |  T007 (progress.ts)  |  T008 (store)  |  T009 (derivations)
US1:      T012 (i18n) |  T013 (GuestProgressNote)
US2:      T018 (course route) | T019 (unit route)
US3:      T021–T025 (back-end) alongside T026–T027 (front-end lib)
Polish:   T033 (CLAUDE.md) | T034 (cleanup)
```

## Implementation Strategy

1. **MVP** = Phases 1–4 (US1 + US2): guests get the full progress experience in their browser; nothing is lost because the local copy is simply kept until US3 ships.
2. **Increment 2** = US3: carry-over into accounts (back-end bulk endpoint + sync).
3. **Increment 3** = US4 hardening review, then Polish.
Each checkpoint is independently demonstrable with the quickstart scenario named in its phase.
