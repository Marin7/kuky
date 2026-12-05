# Feature Specification: Lesson Pages

**Feature Branch**: `061-lesson-pages`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "We need to enhance the lessons a lot, but I will do separate specs for it. Let's start with the ability to see a lesson. Once a user opens a lesson, they should see multiple pages, like 15 let's say. Each page will be just a title and a short description for now. In the admin panel, I want to be able to customize each page, but for now just a title and description."

## Clarifications

### Session 2026-12-05

- Q: Is the page count per lesson fixed at 15? → A: No. The count is not fixed; the teacher creates each page herself, up to a maximum of 50 pages per lesson. Lessons have no pages until she creates them.
- Q: Does each page have its own shareable address? → A: Yes. Each page of a lesson has its own address, so reloading keeps the visitor on the same page, back/forward move between pages, and a shared link opens that exact page.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open a lesson and read through its pages (Priority: P1)

A visitor browsing a unit's lesson list opens a lesson. They land on the lesson's first page, which shows a title and a short description, and can move through the lesson's pages one by one (next / previous) and see where they are in the lesson through a row of numbered page buttons with the current page highlighted. They can jump to a specific page by selecting its number. The current unit and lesson are shown at the top left. A lesson can have any number of pages from 0 to 50.

**Why this priority**: This is the core of the request — being able to "see a lesson". Without it the lesson is just a list entry with nothing behind it.

**Independent Test**: With a lesson that has pages, open it from its unit page, confirm the first page's title and description are shown, step through every page to the last one, and go back to the first.

**Acceptance Scenarios**:

1. **Given** a lesson with 15 pages, **When** a visitor opens it from the unit page, **Then** the first page is shown with its title and description and a row of numbered buttons 1–15 with button 1 highlighted. Likewise a lesson with 3 pages shows buttons 1–3, and a lesson with a single page shows no page buttons or next/previous controls.
2. **Given** the visitor is on page 1, **When** they go to the next page, **Then** page 2's title and description are shown and the indicator updates.
3. **Given** the visitor is on the last page, **When** they look for a way forward, **Then** "next" is not offered, and they can go back to the previous page or return to the unit.
4. **Given** the visitor is on page 1, **When** they look for a way back, **Then** "previous" is not offered.
5. **Given** a visitor who is not signed in, **When** they open a lesson, **Then** they see its pages exactly like any other visitor (lessons are public today).
6. **Given** a lesson that has no pages yet, **When** a visitor opens it, **Then** they see a friendly "this lesson has no content yet" message with a way back to the unit.
7. **Given** the visitor is on page 7, **When** they reload the browser or open a link they copied from that page, **Then** page 7 is shown again (not page 1).
8. **Given** the visitor has moved from page 1 to page 2 to page 3, **When** they use the browser's back button, **Then** page 2 is shown, then page 1.
9. **Given** a lesson that does not exist, **When** someone visits its address, **Then** they see a clear "lesson not found" message with a way back.

---

### User Story 2 - Teacher builds and customizes a lesson's pages (Priority: P1)

In the admin panel the teacher selects a lesson and sees its pages in order (initially none). She creates pages one at a time — each new page is added at the end — and gives each a title and a short description. She can edit any page later, and delete a page she no longer wants. A lesson can hold at most 50 pages. Saved changes appear immediately to visitors opening the lesson.

**Why this priority**: Pages only exist because the teacher creates them; without this a lesson has nothing to show.

**Independent Test**: In the admin panel pick a lesson with no pages, create three pages with titles and descriptions, then open the lesson as a visitor and confirm the three pages appear in creation order; edit page 2 and delete page 3 and confirm the visitor view reflects both.

**Acceptance Scenarios**:

1. **Given** the teacher selects a lesson in the admin panel, **When** the page list loads, **Then** all of the lesson's pages are listed in order with their title and description (or an empty state if none).
2. **Given** the teacher fills in a title and description and saves a new page, **When** the save succeeds, **Then** the page is added at the end of the lesson and visible to visitors on the next view.
3. **Given** the teacher edits an existing page's title or description, **When** she saves, **Then** the change is stored and visible on the next view.
4. **Given** the teacher deletes a page after confirming, **When** the deletion succeeds, **Then** the page disappears and the remaining pages keep their relative order, numbered contiguously.
5. **Given** a lesson already has 50 pages, **When** the teacher tries to create another, **Then** it is refused with a clear message that the maximum was reached.
6. **Given** the teacher leaves the title empty or exceeds a length limit, **When** she tries to save, **Then** the save is refused with a clear message and nothing is changed.
7. **Given** a non-teacher user, **When** they try to create, edit, or delete lesson pages, **Then** the action is refused.

---

### User Story 3 - Pages follow their lesson (Priority: P2)

Pages belong to their lesson: deleting a lesson removes its pages, and moving a lesson to another unit keeps them.

**Why this priority**: Keeps existing lesson management consistent, but is secondary to viewing and editing pages.

**Independent Test**: Move a lesson that has pages to another unit and confirm its pages are intact; delete a lesson and confirm its pages are gone.

**Acceptance Scenarios**:

1. **Given** a lesson with pages, **When** the teacher moves it to another unit, **Then** it keeps all its pages and their content.
2. **Given** a lesson with pages, **When** the teacher deletes the lesson, **Then** its pages are deleted with it and are no longer accessible.
3. **Given** a lesson that existed before this feature, **When** it is opened, **Then** it shows the "no content yet" state until the teacher adds pages.

---

### Edge Cases

- A page whose description is empty displays only its title (no blank "description" block or broken layout).
- A visitor lands on a page number outside the lesson's range, or one that is not a number (e.g. page 99, 0, or "abc"): they are shown the nearest valid page (first or last, or first for a non-number) rather than an error, and the address is corrected to match.
- A shared link to a page that was later deleted shows the nearest remaining page, not an error.
- Very long titles/descriptions within the allowed limits wrap cleanly on small (mobile) screens.
- Two edits to the same page in quick succession: the last saved version wins; no duplicate pages are created.
- Two creations racing at the limit never push a lesson past 50 pages.
- Moving a lesson to another unit keeps its pages and their content.
- A lesson with exactly one page shows the page with no next/previous controls.
- A visitor viewing a page while the teacher deletes it sees a valid page (nearest remaining) or the "no content yet" state on the next navigation, never a broken screen.
- Reordering pages is not part of this feature; pages stay in the order they were created (deleting one closes the gap).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A lesson MUST be able to hold from 0 to 50 ordered pages; the count is not fixed. A new lesson starts with no pages.
- **FR-002**: Each page MUST have a title and a short description.
- **FR-003**: Opening a lesson MUST show its pages one at a time, starting from the first page, with the current page's title and description.
- **FR-004**: The lesson view MUST show a row of numbered page buttons (one per page) with the current page highlighted, let the visitor jump to any page by selecting its number, and let them move to the next and previous page. It MUST NOT show a "Page X of N" text, and it MUST show the current unit and lesson title at the top left.
- **FR-004a**: Each page of a lesson MUST have its own shareable address; opening that address, or reloading it, MUST show that page, and the browser's back/forward buttons MUST move between the pages the visitor has viewed.
- **FR-005**: The lesson view MUST hide "previous" on the first page and "next" on the last page.
- **FR-006**: The lesson view MUST offer a way back to the lesson's unit.
- **FR-007**: Lesson pages MUST be viewable by anyone, signed in or not, consistent with how units and lessons are visible today.
- **FR-008**: Each unit's lesson list MUST let visitors open a lesson to view its pages.
- **FR-009**: A lesson with no pages MUST show a clear "no content yet" message with a link back to the unit.
- **FR-010**: The teacher MUST be able, from the admin panel, to pick a lesson and see all of its pages in order.
- **FR-011**: The teacher MUST be able to create a page (title and description); a new page is added at the end of the lesson.
- **FR-012**: The teacher MUST be able to edit the title and description of any page and save the change.
- **FR-013**: The teacher MUST be able to delete a page, after confirming; remaining pages keep their relative order and the numbering stays contiguous.
- **FR-014**: The system MUST refuse to create a page when the lesson already has 50 pages, with a clear message.
- **FR-015**: A page title MUST be required and limited to 100 characters; a description MUST be limited to 300 characters and MAY be empty. Invalid input MUST be rejected with a clear message and leave the data unchanged.
- **FR-016**: Only the teacher MUST be able to create, edit, or delete pages; other users, including students, MUST be refused.
- **FR-017**: Deleting a lesson MUST also remove its pages; moving a lesson to another unit MUST keep its pages and content.
- **FR-018**: An unknown lesson MUST show a clear "not found" message with a link back.
- **FR-019**: Changes saved by the teacher MUST be visible to visitors the next time they open or reload the lesson, without any further action.

### Key Entities

- **Lesson Page**: One of the ordered pages inside a lesson. Has a position (1–50, in creation order), a title, and a short description. Belongs to exactly one lesson.
- **Lesson** (existing): Gains 0–50 pages as described above; its title/description, ordering within a unit, and move behavior are otherwise unchanged. Deleting it also deletes its pages.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can open any lesson with N pages from its unit page and reach page N in at most N−1 "next" actions, with the correct title and description at each step.
- **SC-002**: A lesson with no pages never shows a blank or broken screen; 100% of such lessons show the "no content yet" message.
- **SC-003**: The teacher can create a page, or change an existing page, and see it reflected for visitors within one reload, in under 1 minute from selecting the lesson.
- **SC-008**: 100% of lesson pages can be reopened from a copied address or a browser reload and show the same page.
- **SC-004**: A lesson page appears to the visitor in under 2 seconds on a typical connection.
- **SC-005**: Lesson pages are readable and operable without horizontal scrolling on phone-sized screens.
- **SC-006**: 0 non-teacher users can create, modify, or delete a page.
- **SC-007**: No lesson ever holds more than 50 pages, including when the teacher creates pages rapidly.

## Assumptions

- The page count is per lesson and teacher-controlled (0–50). The teacher creates every page herself; there are no auto-generated or placeholder pages.
- Reordering pages is out of scope; pages appear in creation order. Deleting a page is included so the teacher can correct mistakes.
- Page content is limited to title and short description for now; rich content, slides, images, activities, and student progress tracking are explicitly out of scope and will be covered by separate specs.
- Title/description length limits mirror those of units and lessons (100 / 300 characters), except that a page description may be empty.
- Viewing is public like the existing unit and lesson lists; no sign-in or student status is required.
- Page content is plain text, shown in Spanish UI consistent with the rest of the site.
- Admin editing lives in the existing Lecciones tab of the admin panel and reuses its lesson selection.
- Depends on the existing Lessons feature (`specs/060-course-lessons/`) for lesson identity and the unit page listing lessons.
