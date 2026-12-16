# Feature Specification: Guest Course Progress Stored in the Browser

**Feature Branch**: `096-guest-browser-progress`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Guest course progress stored in the browser (local storage). Today only signed-in learners have course progress (spec 078). Goal: signed-out visitors get the same progress experience, stored only in their browser, and that progress is carried into their account when they sign in or register. Includes a public, structure-only course outline for counting, a bulk own-account upload on sign-in, and one progress source the routes use whether the visitor is signed in or not. Out of scope: syncing across devices without an account, teacher visibility of guest progress, storing activity answers, and changing how completion is decided."

## Clarifications

### Session 2026-12-16

- Q: Should the learner see a message after their browser progress is carried into their account? → A: No — no message; the uploaded pages simply appear in their progress counts.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A guest completes lesson pages with "Continuar" (Priority: P1)

A signed-out visitor opens a lesson page. They get exactly the flow signed-in learners have since spec 078: the page-level **Comprobar** while an activity with a check step is unfinished, then **Continuar**, disabled until every activity shown on the page is done (again on every visit). Clicking **Continuar** records the page as completed **in this browser** and moves on the same way as for signed-in learners: next page → first page of the next lesson of the unit that has published pages → the unit page. Completed pages carry the "Completada" mark, their page-number buttons show a check, and from the wide (xl) layout up the course outline appears on the left with the visitor's checks.

**Why this priority**: This is the core of the feature: without recording completions in the browser there is nothing to count, show or carry into an account.

**Independent Test**: In a fresh browser, signed out, open a lesson, complete the activities of page 1, click **Continuar**, reload, and confirm page 1 shows "Completada" and a check on its page number, and that the course outline (wide screen) marks it.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor on page 1 of a 3-page lesson without activities, **When** they click **Continuar**, **Then** page 1 is recorded in the browser and page 2 is shown.
2. **Given** a signed-out visitor on a page with an unfinished activity, **When** the page is shown, **Then** the bottom button is disabled (or reads **Comprobar** for activities with a check step) with the same explanation signed-in learners see.
3. **Given** a signed-out visitor on the last page of the last lesson of a unit, **When** they click **Continuar**, **Then** the page is recorded and the unit page is shown.
4. **Given** a page the visitor already completed in this browser, **When** they return to it, **Then** it shows "Completada", its activities start fresh and **Continuar** is gated again; the completion never goes away.
5. **Given** a signed-out visitor on a wide screen, **When** they open a lesson, **Then** the course outline is shown with their completed pages checked and the current page highlighted, and it updates as soon as they click **Continuar**.
6. **Given** a signed-out visitor, **When** the bottom bar is shown, **Then** the note says their progress is saved only in this browser and that signing in keeps it on any device.

---

### User Story 2 - A guest sees progress on the course and unit pages (Priority: P1)

On the course page (`/cursos/{id}`) a signed-out visitor sees the same overall course bar and per-unit bars and counts as a signed-in learner ("X de Y páginas", completed mark, or no content), and on the unit page (`/unidades/{id}`) the same per-lesson bars, all calculated from the pages they completed in this browser against the content that is currently published.

**Why this priority**: The visible payoff of Story 1 and the reason a guest keeps going; it completes the "same experience" promise.

**Independent Test**: As a guest, complete 2 of the pages of a unit; open the course page and the unit page and check the counts and bars match exactly what a signed-in learner who completed the same pages sees.

**Acceptance Scenarios**:

1. **Given** a guest who completed 7 of a unit's 12 published pages in this browser, **When** they open the course page, **Then** that unit shows 7 of 12 pages with the bar filled accordingly, and the course header shows the course-wide count.
2. **Given** a guest who completed every published page of a lesson, **When** they open the unit page, **Then** that lesson card shows the completed mark.
3. **Given** a unit with no published pages, **When** a guest opens the course page, **Then** that unit shows no bar, just that it has no content yet, as for signed-in learners.
4. **Given** a guest who completed a page that the teacher later deleted or unpublished, **When** any progress is shown, **Then** that page is counted nowhere (neither as completed nor in totals).
5. **Given** the teacher publishes a new page in a lesson the guest had finished, **When** the guest opens the unit page, **Then** that lesson's total grows by one and it is no longer marked completed.

---

### User Story 3 - Guest progress is carried into the account on sign-in or registration (Priority: P2)

A guest who has completed pages in this browser signs in or creates an account. Their browser completions are added to that account's progress on the server in one go, after which the browser's copy is cleared and, from then on, progress is saved only on the server. Pages the account had already completed keep their original completion date.

**Why this priority**: It turns guest progress into lasting progress and gives a reason to register, but Stories 1–2 already deliver value on their own.

**Independent Test**: As a guest, complete 3 pages; register a new account; open the course page and confirm those 3 pages count for the account; sign out and confirm the guest view starts again from no progress in this browser.

**Acceptance Scenarios**:

1. **Given** a guest with 3 completed pages in this browser, **When** they register an account, **Then** the account's progress includes those 3 pages and the browser no longer holds any guest completions.
2. **Given** a guest with completions, **When** they sign in to an account that had already completed one of those pages, **Then** that page keeps its original completion date and the others are added.
3. **Given** a guest with completions including a page that has since been deleted or unpublished, **When** they sign in, **Then** the other pages are added and the gone page is silently skipped; the sign-in is not disturbed.
4. **Given** a guest with completions, **When** they sign in and the upload fails (network or server error), **Then** sign-in itself works normally, the browser keeps its copy, and the upload is tried again at the next opportunity (the next page load where the visitor is signed in).
5. **Given** a signed-in learner, **When** they sign out, **Then** nothing of their server progress is copied into the browser; the guest view shows only what the browser holds (normally nothing).
6. **Given** a signed-in learner, **When** they click **Continuar**, **Then** the completion is saved only on the server, exactly as in spec 078, and nothing is written to the browser.
7. **Given** a guest with completions who signs in, **When** the first progress view after sign-in is shown, **Then** it already includes the uploaded pages (the upload is done before the account's progress is read), and no message, prompt or confirmation about the carry-over is shown.

---

### User Story 4 - Browsers without usable storage keep today's behaviour (Priority: P3)

When the browser's storage cannot be used (private mode that refuses it, storage disabled, quota exceeded, or unreadable data), a signed-out visitor gets exactly today's signed-out experience: no **Continuar**, the plain "next page" navigation, the existing "sign in to save your progress" note, and no progress anywhere, with no error shown.

**Why this priority**: A safety net; rare, but the site must never break or show errors because of it.

**Independent Test**: Block site storage in the browser, open a lesson, course and unit page signed out, and confirm they look and behave as before this feature, with no error messages or console errors from progress.

**Acceptance Scenarios**:

1. **Given** a browser that refuses storage, **When** a signed-out visitor opens a lesson, **Then** they see today's signed-out navigation and note, and no progress.
2. **Given** stored guest data that cannot be understood (corrupt, or an unknown format), **When** a signed-out visitor opens a page, **Then** it is treated as no progress (and may be replaced on the next successful save); nothing breaks.
3. **Given** storage that becomes full while a guest clicks **Continuar**, **When** the save fails, **Then** the visitor still moves on as usual, no error is shown, and the page is simply not marked completed.

---

### Edge Cases

- **Auth state not yet known**: until it is known whether the visitor is signed in, neither guest nor account progress is shown, so nothing flashes or switches mode.
- **Several tabs**: a completion recorded as a guest in one tab is reflected in another tab of the same browser no later than its next page load; two tabs uploading after sign-in add each page once.
- **Shared computer**: guest progress stored in a browser is added to whichever account signs in next in that browser — including someone else's account. This is an accepted trade-off (see Assumptions).
- **Many stored completions**: if the browser holds more completions than one upload accepts, the most recently completed ones up to the limit are sent and all of them are removed from the copy after success; anything beyond is dropped (only reachable with far more pages than the site has).
- **Upload refused because the session expired**: treated as a failed upload; the copy is kept and retried after the next sign-in.
- **Stored ids that are not page ids**: ignored when counting and skipped by the upload.
- **Lesson with no published pages**: as in spec 078 — "no content yet", no **Continuar**, skipped by **Continuar** when moving to the next lesson.
- **Teacher preview and page builder**: unchanged; they never read or write guest progress.
- **Theory lessons**: a guest gets **Continuar** on the single theory page exactly like on regular pages.

## Requirements *(mandatory)*

### Functional Requirements

**Guest lesson flow**

- **FR-001**: When the visitor is signed out and browser storage is usable, lesson pages MUST offer the same completion flow as for signed-in learners (spec 078): page-level **Comprobar** where applicable, then **Continuar** gated by every activity shown on the page, again on every visit, using the same rules for what completes an activity.
- **FR-002**: For a guest, **Continuar** MUST record the page as completed in this browser only, then navigate exactly as for signed-in learners (next page → next lesson of the unit with published pages → unit page).
- **FR-003**: For a guest, completed pages MUST show the "Completada" mark and a check on their page-number buttons, and from the wide (xl) layout up the course outline MUST be shown with the guest's completed pages checked and the current page highlighted, updated immediately after **Continuar**.
- **FR-004**: The note shown to guests MUST say that their progress is saved only in this browser and that signing in keeps it on any device, in every site language.
- **FR-005**: Completion recorded in the browser MUST be permanent and idempotent in the same way as on the server: re-completing a page changes nothing and nothing the guest does on a page removes it. There is no "clear my progress" action in this feature.

**Guest progress on course and unit pages**

- **FR-006**: For a guest, the course page MUST show the course-wide bar and each unit's bar and counts, and the unit page each lesson's bar and counts, with the same presentation and rules as for signed-in learners (completed mark when all done; no bar when there is no published content).
- **FR-007**: Guest counts and totals MUST be computed against the currently published content and structure, exactly like signed-in counts: only published pages count, in whichever lesson and unit they currently belong to; stored completions of pages that no longer exist or are no longer published are ignored everywhere.

**Public course structure**

- **FR-008**: The system MUST provide a public, read-only course outline that anyone (signed in or not) can read: the course's units → lessons → published pages in reading order, with titles and lesson kind as needed for the outline, and **no** completion information. Units and lessons without published pages MUST be left out, matching the existing own-account outline.
- **FR-009**: The existing own-account progress reads and the single-page completion MUST keep their current meaning and results.

**Browser storage**

- **FR-010**: Guest progress MUST be kept under one versioned storage entry in the browser, holding only the completed page ids and, for each, when it was first completed in this browser. Nothing else, and nothing personal, is stored.
- **FR-011**: Guest progress MUST only be read and written in the browser after the page has loaded (never while rendering on the server), and nothing progress-related (guest or account) MUST be shown until it is known whether the visitor is signed in.
- **FR-012**: If browser storage is unavailable or its content cannot be understood, signed-out visitors MUST get today's signed-out experience (no **Continuar**, plain next-page navigation, today's sign-in note, no progress) without errors. A failed write during **Continuar** MUST NOT block navigation or show an error.

**Carrying progress into an account**

- **FR-013**: The system MUST offer an own-account bulk completion request taking a list of page ids. It MUST identify the account from the session only (never from an id in the request), be idempotent and insert-only (an already-completed page keeps its first completion date), silently skip ids that are unknown, malformed or of unpublished pages, and refuse requests above a fixed maximum number of ids (1,000). It records nothing for signed-out callers.
- **FR-014**: Whenever the visitor is (or becomes) signed in in a browser that holds guest completions — after signing in, after registering, or on any later page load — the browser MUST send them all in one bulk request (the most recent up to the limit), **before** reading the account's progress for display, and, only after the server confirmed the request, remove from its copy every completion it read for that upload (including any dropped over the limit); completions recorded in the meantime stay. The carry-over is silent: the learner is neither asked first nor shown a confirmation; the pages simply appear in their progress.
- **FR-015**: If the upload fails, the browser MUST keep its copy unchanged and try again at the next opportunity; sign-in, registration and page display MUST NOT be disturbed by the failure, and while signed in the displayed progress is the account's server progress only.
- **FR-016**: Progress MUST never be copied from the server into the browser: signing out does not populate guest progress, and while signed in, **Continuar** saves only on the server (spec 078 behaviour unchanged).

**Single progress source**

- **FR-017**: The lesson, unit and course pages MUST obtain progress (counts, completed pages, outline checks, recording a completion) from one shared progress source that serves the account's server progress when signed in and the guest's browser progress when signed out, rather than each page choosing and computing on its own.
- **FR-018**: Signed-in learners MUST see no change in behaviour, appearance or saved data compared to spec 078, apart from the one-time upload of guest completions described above.

### Key Entities

- **Guest completion (browser)**: one page completed in this browser while signed out — the page id and when it was first completed here. Belongs to the browser, not to a person; never sent anywhere except in the bulk upload to the account that signs in.
- **Guest progress record (browser)**: the single versioned entry holding all guest completions of this browser.
- **Public course outline**: the course's current published structure (units → lessons → pages in reading order) without any completion data; combined in the browser with guest completions to derive course, unit and lesson progress and the outline's checks.
- **Page completion (server, existing)**: unchanged from spec 078; the bulk upload creates these for the signed-in account, never modifying existing ones.
- **Course / unit / lesson progress (derived)**: completed published pages out of total published pages, computed live — on the server for accounts, in the browser for guests, with the same rules.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For the same set of completed pages, a guest and a signed-in learner see identical counts, bars, completed marks and outline checks on the course, unit and lesson pages in 100% of compared cases.
- **SC-002**: A guest who completes pages, closes the browser and comes back in the same browser finds all of them still completed.
- **SC-003**: After a guest signs in or registers, 100% of their stored completions of currently published pages appear in the account's progress on the first progress view, and the browser holds no guest completions afterwards (when the upload succeeded).
- **SC-004**: A failed upload never loses guest completions: on the next successful attempt all of them reach the account.
- **SC-005**: With browser storage blocked, signed-out pages produce no visible errors and behave exactly as before this feature.
- **SC-006**: Course, unit and lesson pages show guest progress in about the same time as signed-in progress (no more than 1 extra second, perceived).
- **SC-007**: Signed-in learners notice no difference compared to spec 078.

## Assumptions

- **Shared computers (accepted trade-off)**: guest progress belongs to the browser, not to a person. Whoever signs in next in that browser receives it in their account, even if someone else earned it. This is accepted: progress only affects the learner's own view, carries no grade, and the risk is small.
- **Self-inflation (accepted, unchanged from spec 078)**: the server does not verify that a page's activities were done; anyone can only inflate their own progress — as a guest in their own browser, and through the upload only in the account they are signed in to.
- The bulk upload sends page ids only; pages new to the account get the server's time as their completion date. The completion time stored in the browser is used only on the browser side (for example to choose the most recent completions when over the upload limit); client times are never trusted for the account's record.
- The upload limit of 1,000 ids comfortably exceeds the number of published pages the four courses are expected to hold; the over-limit rule only guards against unusual browsers.
- Guest progress has no expiry; it lasts as long as the browser keeps the site's storage. Clearing site data loses it, which the guest note implies ("only in this browser").
- The public course outline exposes nothing beyond what the public lesson and unit pages already show (titles and order of published content).
- Suggested shapes, to be confirmed in planning: storage entry `kuky.progress.v1`; public outline readable at the course level next to the existing public course read; bulk request `PUT /api/v1/me/progress/pages` with `{pageIds: [...]}`.
- Out of scope: syncing across devices without an account, teacher visibility of guest progress, storing activity answers, changing how completion is decided, and any way to reset progress.
