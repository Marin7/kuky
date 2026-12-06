# Feature Specification: Course Progress Tracking

**Feature Branch**: `078-course-progress-tracking`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Track course progress for logged-in users. Each page progress must be tracked. A page is marked as completed when the user clicks on a new button "Continuar". On pages with activities, this button is blocked until the activity is completed. Add some form of visualization on the course page to see how much the user has completed in each unit. If a user comes back to a completed page, they can do again the activity fresh, but the progress does not change, it stays as completed."

## Clarifications

### Session 2026-12-06

- Q: Does using **Mostrar respuesta** count as completing an activity (unlocking **Continuar**)? → A: Yes — revealing the answer counts as completed.
- Q: Whose progress is tracked? → A: Every signed-in account (user, student, teacher), for now; restricting it to students may come later.
- Q: Is navigation locked to the learner's progress? → A: No — every page and lesson stays freely viewable; only completing a page is gated by its activities.
- Q: Does the teacher see learners' course progress? → A: Not in this feature; learners see only their own progress, a teacher view is a later feature.
- Q: On an already-completed page, is **Continuar** enabled straight away? → A: No — it is gated by the page's activities again, exactly as on a first visit; the completion itself never changes.
- Q: Where does **Continuar** lead at the end of a unit, and what about lessons without pages? → A: Back to the unit page; lessons with no pages are skipped when moving to the next lesson.
- Q: Is overall course progress shown? → A: Yes, in the course page header (completed pages out of the course's total, with a bar); not on the `/cursos` list cards.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete a lesson page with "Continuar" (Priority: P1)

A signed-in learner reads a lesson page. At the bottom of the page there is a **Continuar** button. Clicking it records the page as completed for that learner and takes them to the next page of the lesson. On the last page of a lesson, it takes them to the first page of the next lesson in the same unit, or back to the unit page if this was the unit's last lesson.

**Why this priority**: Without recording completed pages, there is nothing to show. This is the core of the feature and works on its own: progress is saved even before any visualization exists.

**Independent Test**: Sign in, open a lesson page without activities, click **Continuar**, reload the page and confirm (through the stored progress) that the page counts as completed and the learner moved to the next page.

**Acceptance Scenarios**:

1. **Given** a signed-in learner on page 1 of a 3-page lesson with no activities, **When** they click **Continuar**, **Then** page 1 is recorded as completed and page 2 is shown.
2. **Given** a signed-in learner on the last page of a lesson that is not the last in its unit, **When** they click **Continuar**, **Then** that page is recorded as completed and the first page of the next lesson in the unit is shown.
3. **Given** a signed-in learner on the last page of the last lesson of a unit, **When** they click **Continuar**, **Then** that page is recorded as completed and the unit page is shown.
4. **Given** a signed-in learner on a theory lesson (a single scrolling page), **When** they click **Continuar** at the bottom, **Then** the theory page is recorded as completed and navigation continues as in scenarios 2–3.
5. **Given** a signed-out visitor on any lesson page, **When** the page is shown, **Then** no **Continuar** button is shown, the existing page navigation works as before, and a short note invites them to sign in to save their progress.

---

### User Story 2 - "Continuar" waits until the page's activities are done (Priority: P1)

On a page that contains one or more activities (choice activity, fill-in-the-answer, multi-blank, drag-and-drop with blocks, matching), the **Continuar** button is visibly disabled, with a short reason, until every activity on that page has been completed. As soon as the last activity is completed, **Continuar** becomes available.

**Why this priority**: The teacher's requirement is that a page with exercises only counts as done once the exercises are done. Without this, progress would mean only "the learner clicked past it".

**Independent Test**: Open a page with two activities, confirm **Continuar** is disabled, complete one activity (still disabled), complete the second (now enabled), click it and confirm the page is recorded as completed.

**Acceptance Scenarios**:

1. **Given** a signed-in learner on a page with one activity not yet completed, **When** the page is shown, **Then** **Continuar** is disabled and a message explains that the activities on the page must be completed first.
2. **Given** that page, **When** the learner answers the activity correctly, **Then** **Continuar** becomes enabled without reloading the page.
3. **Given** a page with two activities where only one is completed, **When** the learner looks at **Continuar**, **Then** it is still disabled.
4. **Given** a fill-in-the-answer or matching activity where the learner used **Mostrar respuesta**, **When** the answer is shown, **Then** that activity counts as completed for unlocking **Continuar**.
5. **Given** a page whose activity is not playable (and so is not shown to learners), **When** the page is shown, **Then** that activity does not block **Continuar**.
6. **Given** a page where **Continuar** is disabled, **When** the learner uses the page numbers or the previous-page button, **Then** they can still move freely between pages; only completion is gated, not browsing.

---

### User Story 3 - See unit progress on the course page (Priority: P2)

On a course page (`/cursos/{id}`), a signed-in learner sees, on each unit card, how much of that unit they have completed: a progress bar with the number of completed pages out of the unit's total pages (for example "7 de 12 páginas") and a clear "completed" mark when a unit is fully done.

**Why this priority**: This is the visible payoff that motivates the learner, but it depends on Story 1's stored progress.

**Independent Test**: With some pages of a unit completed, open the course page and check that the unit shows the right count and proportion; complete the remaining pages and check that the unit shows as completed.

**Acceptance Scenarios**:

1. **Given** a unit with 12 pages across its lessons of which the learner completed 7, **When** the learner opens the course page, **Then** that unit shows 7 of 12 pages and a bar filled to about 58%.
2. **Given** a unit with all its pages completed, **When** the course page is shown, **Then** that unit shows as completed (full bar and a completed mark).
3. **Given** a unit with no pages yet, **When** the course page is shown, **Then** that unit shows no progress bar and no percentage, just that it has no content yet.
4. **Given** a signed-out visitor, **When** they open the course page, **Then** unit cards look as they do today, with no progress shown.
5. **Given** a course whose units hold 30 pages in total of which the learner completed 9, **When** the learner opens the course page, **Then** the course header shows 9 of 30 pages and a bar filled to 30%.

---

### User Story 4 - Revisit a completed page (Priority: P2)

A learner returns to a page they already completed. The page's activities start fresh, with no earlier answers, marks or feedback, and they can do them again. Whatever they do, the page stays completed. **Continuar** is gated exactly as on a first visit: to move on with it, they complete the page's activities again (page numbers and the previous-page button still let them leave freely).

**Why this priority**: The user stated this behaviour explicitly. It protects earned progress and allows practice.

**Independent Test**: Complete a page with an activity, go back to it, confirm the activity is reset, give a wrong answer, leave, and confirm the unit's progress count did not drop.

**Acceptance Scenarios**:

1. **Given** a completed page with an activity, **When** the learner returns to it, **Then** the activity is shown fresh, as if never attempted.
2. **Given** that page, **When** the learner answers wrongly or leaves without finishing, **Then** the page remains completed and the unit progress is unchanged.
3. **Given** a completed page with an activity, **When** it is shown, **Then** the page shows a discreet "Completada" mark and **Continuar** is disabled until the activity is completed again; on a completed page without activities **Continuar** is enabled right away.
4. **Given** a completed page, **When** the learner clicks **Continuar** again, **Then** they move on as in Story 1 and the completion is not duplicated or changed.

---

### User Story 5 - See which lessons and pages are done (Priority: P3)

On the unit page (`/unidades/{id}`), each lesson card shows the learner's progress in that lesson (for example "2 de 5 páginas", or a completed mark). Inside a lesson, the page-number buttons mark the pages the learner has already completed.

**Why this priority**: Helpful orientation that answers "where was I?", but the course-page view (Story 3) already covers the core request.

**Independent Test**: Complete some pages of a lesson, open the unit page and the lesson, and confirm that the lesson card and the page buttons reflect exactly the completed pages.

**Acceptance Scenarios**:

1. **Given** a lesson with 5 pages, 2 of them completed, **When** the learner opens the unit page, **Then** that lesson card shows 2 of 5 pages.
2. **Given** a lesson with completed pages 1 and 3, **When** the learner opens it, **Then** page buttons 1 and 3 carry a completed mark and the others do not.

---

### Edge Cases

- **Content added after completion**: if the teacher adds a page to a lesson the learner already finished, the unit's total grows and the lesson/unit is no longer shown as fully completed; already completed pages stay completed.
- **Content removed**: when a page (or its lesson or unit) is deleted, its completion is no longer counted anywhere; totals and counts only ever include pages that currently exist.
- **Content moved**: when a lesson moves to another unit (or a unit to another course), its pages keep their completion and count toward the unit/course they now belong to.
- **Activity added to a page already completed**: the page stays completed; from then on the new activity gates **Continuar** for every learner, including those who already completed the page.
- **Page completed in another tab or device**: progress is stored per account, so it shows on any device after the next page load.
- **Session expired while on a page**: clicking **Continuar** does not lose the learner's place; they are told the progress could not be saved and asked to sign in again, and the page is not shown as completed.
- **Saving fails (network error)**: the learner sees an error and stays on the page; the page is not shown as completed until the save succeeds, and they can retry.
- **Double click / repeated clicks on Continuar**: the page is recorded once; repeated requests change nothing.
- **Lesson with no pages**: it shows "no content yet" as today, has no **Continuar**, contributes 0 pages to the unit total, and is skipped by **Continuar** when moving from the previous lesson (if only empty lessons follow, **Continuar** leads to the unit page).
- **Account deleted**: the learner's progress is deleted with the account.

## Requirements *(mandatory)*

### Functional Requirements

**Recording progress**

- **FR-001**: The system MUST record, per signed-in account, which lesson pages that account has completed, together with when each page was first completed.
- **FR-002**: Progress MUST be recorded for every signed-in account regardless of role (user, student or teacher). Signed-out visitors have no progress and nothing is recorded for them.
- **FR-003**: A page MUST become completed only when the signed-in learner activates **Continuar** on that page while it is enabled; viewing, scrolling or navigating by page number MUST NOT complete a page.
- **FR-004**: Completion MUST be permanent and idempotent: completing an already-completed page changes nothing, and no action of the learner on the page (wrong answers, retries, leaving) can undo it. There is no "mark as not completed" action in this feature.
- **FR-005**: A learner MUST only be able to record and read their own progress; no learner can read or change another account's progress.
- **FR-006**: The system MUST refuse to record completion for a page that does not exist or is not visible to the learner.

**The Continuar button**

- **FR-007**: For signed-in learners, every lesson page that has content (regular pages and the single theory page) MUST show a **Continuar** button below the page content; it replaces the current "next page" button at the bottom of the page.
- **FR-008**: The existing page-number navigation and the previous-page button MUST keep working as today, for signed-in and signed-out users alike, whether or not **Continuar** is enabled.
- **FR-009**: After the page is recorded, **Continuar** MUST take the learner to the next page of the lesson; from a lesson's last page, to the first page of the next lesson in the same unit that has at least one page (lessons without pages are skipped); when no such lesson follows, to the unit page.
- **FR-010**: Signed-out visitors MUST NOT see **Continuar**; they keep today's navigation (including the "next page" button) and see a short note that signing in saves their progress.

**Activity gating**

- **FR-011**: On every page, whether or not the learner already completed it, **Continuar** MUST be disabled while at least one activity shown on the page is not completed, with a visible explanation of why.
- **FR-012**: An activity MUST count as completed when the learner answers it correctly (a right check) or uses **Mostrar respuesta** where that option exists (revealing unlocks **Continuar** at once; the learner does not have to enter the revealed answer). This applies to every activity type shown on lesson pages: choice activity (the activity whose answers are linked buttons), fill-in-the-answer, multi-blank, drag-and-drop with blocks and matching.
- **FR-013**: Activities that are not shown to learners (non-playable) MUST NOT block **Continuar**; pages without activities have **Continuar** enabled immediately.
- **FR-014**: **Continuar** MUST become enabled as soon as the last pending activity on the page is completed, without a page reload.
- **FR-015**: Activity completion within a visit is not stored; leaving or reloading a page resets its activities and the gating starts again.

**Revisiting completed pages**

- **FR-016**: On a page the learner has already completed, activities MUST start fresh (no earlier answers, marks or feedback) and remain fully playable.
- **FR-017**: On a page the learner has already completed, the page MUST show a discreet "Completada" indicator; gating is unchanged (FR-011), and leaving the page by other navigation never changes the completion.

**Progress visualization**

- **FR-018**: For signed-in learners, each unit on the course page MUST show the number of the unit's pages the learner has completed, the unit's total number of pages, and a progress bar of the completed share.
- **FR-018a**: For signed-in learners, the course page header MUST also show the course's overall progress: completed pages out of the total pages of all its units, with a progress bar; the same rules as FR-019/FR-020 apply (completed mark when all done, nothing shown when the course has no pages).
- **FR-019**: A unit whose pages are all completed MUST be clearly marked as completed; a unit with no pages MUST show no progress bar or percentage.
- **FR-020**: Unit totals and completed counts MUST be computed from the content as it currently exists: only existing pages count, in whichever lesson/unit they currently belong to.
- **FR-021**: For signed-in learners, each lesson card on the unit page MUST show completed pages out of the lesson's pages (with a completed mark when all are done), and the page-number buttons inside a lesson MUST mark completed pages.
- **FR-022**: For signed-out visitors, the course page, unit page and lesson pages MUST look and behave as they do today, apart from the sign-in note of FR-010.

**Data lifecycle**

- **FR-023**: Deleting a page, lesson or unit MUST remove the related completion records (or otherwise exclude them permanently); deleting an account MUST delete that account's progress.

### Key Entities

- **Page completion**: the fact that one account completed one lesson page. Attributes: the account, the page, and the moment it was first completed. At most one per account and page; never edited after creation.
- **Unit progress** (derived, not stored): for one account and one unit, the number of the unit's existing pages completed out of its total pages, and whether it is fully completed.
- **Lesson progress** (derived, not stored): the same for one lesson.
- **Course progress** (derived, not stored): the same for one course, over all pages of all its units.
- Existing entities used: account (user), course, unit, lesson, lesson page, page activities (whose completion is only tracked during a visit, never stored).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in learner who clicks **Continuar** on a page sees that page counted in their unit progress on the next visit to the course page, in 100% of attempts where saving succeeded.
- **SC-002**: On pages with activities, **Continuar** cannot be used before all shown activities are completed in 100% of cases, and becomes available within 1 second of completing the last one.
- **SC-003**: Revisiting and replaying an already-completed page never lowers any unit's or lesson's completed count (verified on every activity type).
- **SC-004**: A learner can tell, in under 5 seconds on the course page, how far along they are in each unit and which units are finished.
- **SC-005**: The course page with progress loads for a signed-in learner in about the same time as without progress (no more than 1 extra second, perceived).
- **SC-006**: Signed-out visitors see no change in lesson, unit and course pages other than the sign-in note.

## Assumptions

- "Logged-in users" means any signed-in account; progress is not limited to accounts with student status, since lessons are public and the teacher also benefits from trying the flow. This is a deliberate "for now" choice: the design should not make a later restriction to students hard.
- "Activity completed" means a right answer, or using **Mostrar respuesta** where it is offered (fill-in-the-answer, matching), so a learner who cannot find the answer is never permanently stuck. Activities without a reveal option (choice, multi-blank, drag-and-drop) allow unlimited retries.
- The unit of progress is the page; lessons and units are not marked separately, their progress is derived from their pages. Pages count equally regardless of length or number of activities.
- On a completed page, **Continuar** is gated again by the page's activities; learners who do not want to redo them can leave with the page numbers, the previous-page button or the back link, and the page stays completed.
- Page navigation stays free: the gating only controls completion, not which pages a learner can view. Lessons and units are not locked in sequence.
- The teacher does not see learners' course progress in the admin panel in this feature; that can be a later feature.
- Overall course progress appears only in the course page header; the course list page (`/cursos`) shows no progress. It may be added later if wanted.
- No progress reset, export or history (beyond the first-completion date) is in scope.
- Existing authentication (HTTP-only cookie session) is reused to identify the learner.
