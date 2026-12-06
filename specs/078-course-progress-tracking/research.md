# Research: Course Progress Tracking

No `NEEDS CLARIFICATION` remained after `/speckit-clarify` (7 answers recorded in the spec). The decisions below settle how the feature fits the existing code.

## R1. What is stored

- **Decision**: One new table, `lesson_page_completions (user_id, lesson_page_id, completed_at)`, primary key `(user_id, lesson_page_id)`. Both columns are foreign keys with **`ON DELETE CASCADE`**. Lesson, unit, course and page totals are **never stored**: they are counted on every read through the current `lesson_pages → lessons → units → courses` chain.
- **Rationale**: The spec makes the page the only unit of progress, and lesson, unit and course progress are derived (Key Entities). Counting live makes FR-020 hold automatically: added pages raise the total, deleted pages vanish, and moved lessons or units count where they now are. The cascades cover FR-023 with no application cleanup. Deleting a page or lesson cascades from `lesson_pages`; a unit can only be deleted when it has no lessons (`UNIT_HAS_LESSONS`); deleting a user cascades from `users`. The data is tiny: a few users × at most a few hundred pages.
- **Alternatives considered**: Storing counters per unit was rejected, because they drift when content changes. A row per lesson or unit was rejected because it isn't needed. A status column (`IN_PROGRESS`/`COMPLETED`) was rejected because only "completed" exists and there's no partial state (FR-015: activity state is never stored).

## R2. Idempotent, permanent completion

- **Decision**: `INSERT … ON CONFLICT (user_id, lesson_page_id) DO NOTHING`, then read the stored row back to return the first `completed_at`. The API exposes no update or delete.
- **Rationale**: This meets FR-004 (permanent, idempotent; double clicks change nothing) and stays safe under concurrent tabs without locks.
- **Alternatives considered**: Select-then-insert was rejected because two requests at once could race into a primary-key violation.

## R3. Where the endpoints live, and how they are protected

- **Decision**: A new top-level `progress` package with endpoints under **`/api/v1/me/progress/**`**. `SecurityConfig` already has `/api/v1/me/**` set to `authenticated()`, so it needs no change. The account always comes from `@AuthenticationPrincipal String email`, the same way `EmailPreferencesController` does it. No endpoint takes a user id, so FR-005 is structural.
- **Rationale**: This follows the existing pattern for data that belongs to the signed-in account. The public lesson, unit and course endpoints stay anonymous and unchanged, so FR-022 holds: signed-out pages see no difference.
- **Alternatives considered**: Adding optional progress to the public `GET /courses/{id}`, `/units/{id}/lessons` and `/lessons/{id}` responses when the cookie is present was rejected. It mixes per-user data into `permitAll` responses, it makes those responses depend on the cookie, and the SSR rule (auth state is loaded in `useEffect`) means the client fetches progress after first render anyway.

## R4. Who is tracked

- **Decision**: Any authenticated account (USER, STUDENT, ADMIN), per clarification Q2. There is no role check beyond `authenticated()`.
- **Rationale**: The spec says "for now". If tracking is later limited to students, that is a single matcher in `SecurityConfig` (`/api/v1/me/progress/**` → `hasAnyRole("STUDENT","ADMIN")`) plus hiding **Continuar** for USER accounts. Nothing in the data model would change.

## R5. Read shapes, matched to the three screens

- **Decision**: Three read endpoints, one per screen:
  - `GET /me/progress/courses/{courseId}` returns course totals and per-unit `{completed, total}`. It feeds the course page header (FR-018a) and the unit cards (FR-018/019).
  - `GET /me/progress/units/{unitId}` returns per-lesson `{completed, total}` and feeds the lesson cards (FR-021).
  - `GET /me/progress/lessons/{lessonId}` returns the completed page ids of that lesson and feeds the page-number marks, the "Completada" mark and the gating (FR-017, FR-021).

  Each is one SQL query with `COUNT(*)` and `COUNT(c.lesson_page_id)` over a `LEFT JOIN lesson_page_completions c ON c.user_id = :user`, grouped by unit or lesson. Every unit or lesson appears, with zero pages too, so the client can say "no content yet".
- **Rationale**: Each screen makes one small request. Unknown course, unit or lesson ids return 404 with the existing not-found codes. SC-005 is met easily at this scale.
- **Alternatives considered**: A single "everything for me" endpoint was rejected because it over-fetches and is harder to test.

## R6. Recording a completion

- **Decision**: `PUT /api/v1/me/progress/pages/{pageId}` (idempotent, no body) returns `200 {pageId, completedAt}`. An unknown page returns `404 LESSON_PAGE_NOT_FOUND` (FR-006: every existing page is public, so "visible" equals "exists"). PUT is used because the operation sets a fact rather than creating a sub-resource each time.
- **Server trust**: The server does **not** check that the page's activities were completed. Activity state is client-only by design (nothing about visitor answers is stored, specs 069–077), and progress is the learner's own motivation, not a grade. A user who calls the API directly can only inflate their own progress. This trade-off is noted and accepted; server-side proof would require storing activity attempts, which the spec rules out (FR-015).

## R7. Where "Continuar" goes next

- **Decision**: Add **`nextLessonId`** (nullable UUID) to the public `GET /api/v1/lessons/{id}` `lesson` object. It is the next lesson of the same unit by `display_order` that has at least one page. The client then navigates to the next page, to `/lecciones/{nextLessonId}` (page 1), or to `/unidades/{unitId}` when it is `null` (FR-009, clarification Q6).
- **Rationale**: The client then needs no extra request to find the next lesson, and skipping empty lessons runs in one SQL query (`… AND EXISTS (SELECT 1 FROM lesson_pages …) ORDER BY display_order LIMIT 1`). The value is public, not personal, so it belongs in the public view.
- **Alternatives considered**: Fetching `/units/{id}/lessons` on click was rejected: it adds an extra request and still cannot see which lessons are empty without page counts.

## R8. Gating "Continuar" on the page's activities (front-end only)

- **Decision**:
  - **Which activities count**: the top-level blocks of the current page whose type is `ACTIVITY`, `FILL_ANSWER`, `MULTI_BLANK`, `MATCHING` or `DRAG_DROP_LINKED`. The public lesson already **omits non-playable activities** (specs 074–077), so the list is exactly "activities shown" (FR-013). Activities are top-level only (`Arrangement.noGroup`), so groups need no scanning. This is a pure function, `requiredActivityIds(blocks)`, in a new `lib/pageProgress.ts`.
  - **Done signal**: a new page-level `PageCompletionProvider` / `useReportActivityDone(id, done)` (`components/lessons/PageCompletionContext.tsx`). Each activity view (`ActivityBlockView`, `FillAnswerBlockView`, `MultiBlankBlockView`, `MatchingBlockView`, `LinkedDragDropBlockView`) already knows its own done state from its provider (`correct`, or `revealed` for fill-in and matching per clarification Q1), and reports it in an effect. The lesson route reads `allDone = required ⊆ doneIds` to enable **Continuar** with no reload (FR-014).
  - **Fresh state on every visit** (FR-015/016, clarification Q5): render the page's `BlockRenderer` and `PageCompletionProvider` with `key={page.id}`. Every page change, including going back to a page, then remounts all activity providers. This fixes a gap that exists today: the providers sit above the page content without a key, so a revisited page could keep its earlier state during the same visit.
- **Rationale**: This reuses the state the activity providers already keep and adds one small context. No activity provider changes its own logic.
- **Alternatives considered**: Lifting every provider's state into the route was rejected as too invasive. Polling the DOM for "correct" markers was rejected as fragile.

## R9. Signed-in detection and the "Continuar" bar

- **Decision**: The lesson route loads `getMe()` in `useEffect` (SSR rule), giving three states: unknown, signed in, signed out. Signed out keeps today's previous/next bar, plus a short "Inicia sesión para guardar tu progreso" note linking to `/cuenta` (`SignInToSaveNote`, FR-010). While unknown, only the previous button is shown (no next button, no **Continuar**, no note), so nothing flashes for signed-in learners. Signed in: the previous button stays, and **Continuar** replaces the next button (FR-007/008). It shows on every page that has content, including the last page and the single theory page. A disabled **Continuar** shows the reason text next to it, linked with `aria-describedby`.
- **Save failures**: a 401 shows "Tu sesión ha caducado; inicia sesión de nuevo" and stays on the page. Any other error shows a retry message and stays. The page is marked completed in the UI only after a 200 (edge cases).
- **Reuse**: progress API calls go in a new `lib/progress.ts` (constitution III). A shared `ProgressBar` component (`components/progress/ProgressBar.tsx`) wraps the existing Shadcn `Progress` (`components/ui/progress.tsx`) together with the "X de Y páginas" text and a completed mark. It is used on the course header, the unit cards and the lesson cards.

## R10. Tests

- **Decision**: An integration test, `ProgressIntegrationTest` (CI Postgres only, like the other integration tests). It covers: idempotent PUT (same `completedAt`), 404 for an unknown page, 401 signed out, own data only (user B sees none of A's progress), counts per course, unit and lesson including empty units and lessons, counts after adding, deleting and moving content, cascade on deleting a page, lesson or user, and `nextLessonId` skipping empty lessons. A pure front-end helper (`requiredActivityIds`) is covered by browser verification per `quickstart.md`; the project has no front-end unit test runner.
