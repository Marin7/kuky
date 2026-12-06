# Feature Specification: Theory Lessons

**Feature Branch**: `073-theory-lessons`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Create separate lessons in a unit which contain the theory, not activities. Once opened, these lessons have only one page, but it will be scrollable with a lot of information"

## Clarifications

### Session 2026-12-06

- Q: Which elements can a theory page contain? → A: Only reading content — text, images and groups. Buttons, text boxes and all activities are excluded.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher creates a theory lesson in a unit (Priority: P1)

Paula wants to explain grammar or vocabulary (e.g. "Presente de indicativo") in its own lesson, separate from the practice lessons of a unit. In the Lessons tab she creates a lesson and marks it as a **theory lesson**. It appears in its unit next to the other lessons, clearly identified as theory. A theory lesson always has exactly one page, which exists from the moment the lesson is created, so there are no pages to add, delete or reorder.

**Why this priority**: Without a way to create theory lessons nothing else exists; it is the core value and an MVP on its own.

**Independent Test**: In the Lessons tab, create a theory lesson with a title, description and unit; confirm it is listed in that unit marked as theory and already has a single page ready to be edited.

**Acceptance Scenarios**:

1. **Given** the teacher is creating a lesson, **When** she chooses the theory type and saves, **Then** the lesson is created in the chosen unit and already contains one empty page.
2. **Given** a theory lesson exists, **When** the teacher looks at its page management, **Then** she cannot add a second page nor delete the only page.
3. **Given** a unit with regular and theory lessons, **When** the teacher views the unit in the Lessons tab, **Then** each lesson shows whether it is theory or regular, and theory lessons can be reordered and moved between units like any other lesson.
4. **Given** the teacher creates a lesson without choosing a type, **When** she saves, **Then** it is a regular lesson, exactly as lessons behave today.

---

### User Story 2 - Teacher writes the theory content on one long page (Priority: P1)

The teacher opens the theory lesson's single page in the page builder and fills it with explanatory content: formatted text, headings, lists, images, and grouped/side-by-side layouts. Activities (multiple choice, fill-in, true/false, drag-and-drop), buttons and text boxes are not offered for theory lessons, because practice and interaction live in other lessons. The page is allowed to be long.

**Why this priority**: The content is the whole point of a theory lesson; without it the lesson is an empty shell.

**Independent Test**: Open a theory lesson's page in the builder, add several text, image and group elements, confirm no activity, button or text box can be added, save and reload to see everything kept in order.

**Acceptance Scenarios**:

1. **Given** the teacher is editing a theory lesson's page, **When** she looks at the available elements, **Then** only reading elements (text, images, groups) are offered.
2. **Given** a theory page, **When** she adds enough elements to make the page far taller than a screen, **Then** all of them are saved and kept in their arranged order.
3. **Given** a regular lesson page, **When** the teacher edits it, **Then** all elements, including activities, remain available as today.
4. **Given** an attempt to put an activity, button or text box into a theory lesson page by any means, **When** it is submitted, **Then** it is refused with a clear message.

---

### User Story 3 - Student reads the theory as one scrollable page (Priority: P1)

A visitor opens a theory lesson from its unit and sees the whole theory on a single page that they scroll through from top to bottom. There is no "Page X of N" navigation, no previous/next and no jump-to-page, since there is only one page. The lesson title and description appear at the top, and a link leads back to the unit.

**Why this priority**: This is how the audience (students) consumes the feature.

**Independent Test**: Open a theory lesson with long content on a phone-sized and a desktop-sized screen; confirm all content is reachable by scrolling and no page navigation is shown.

**Acceptance Scenarios**:

1. **Given** a theory lesson with a long page, **When** a visitor opens it, **Then** the full content is shown on one page reachable by scrolling, without page navigation controls.
2. **Given** a theory lesson whose page has no content yet, **When** a visitor opens it, **Then** they see the title and description and a friendly "no content yet" message.
3. **Given** a visitor on a phone, **When** they read a theory lesson, **Then** side-by-side layouts stack into a single column and nothing overflows horizontally.
4. **Given** a visitor opens a theory lesson with a page number in the address (e.g. `?pagina=3`), **When** the page loads, **Then** the single page is shown and the address is corrected.

---

### User Story 4 - Visitor recognizes theory lessons in the unit (Priority: P2)

On the unit page, theory lessons are shown among the unit's lessons in their set order and are visibly labeled as theory, so a student can tell "explanation" from "practice" before opening it.

**Why this priority**: Helpful for orientation, but the feature works without it.

**Independent Test**: Open a unit containing a mix of lesson types and confirm theory lessons carry a visible "Teoría" label while regular ones do not.

**Acceptance Scenarios**:

1. **Given** a unit with theory and regular lessons, **When** a visitor opens the unit page, **Then** theory lessons show a "Teoría" label and all lessons keep the teacher's order.

---

### Edge Cases

- A regular lesson that already has pages and/or activities is not converted to theory (type is fixed at creation), so existing content is never lost or hidden.
- Moving a theory lesson to another unit or course keeps its type, page and content.
- Deleting a theory lesson removes its single page and content, as for any lesson.
- A theory page reaching the maximum number of elements gives the same clear "page is full" message as other pages.
- Visitors can always read theory lessons without signing in, like every lesson.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to choose, when creating a lesson, whether it is a regular lesson or a theory lesson; the default is regular.
- **FR-002**: The lesson type MUST be fixed after creation and visible in the teacher's lesson list.
- **FR-003**: Creating a theory lesson MUST automatically give it exactly one page, titled after the lesson.
- **FR-004**: A theory lesson MUST NOT allow adding additional pages or deleting its single page; page-management controls for it MUST be limited to editing that page.
- **FR-005**: The page builder for a theory lesson MUST NOT offer, and the system MUST refuse, any activity element (multiple choice, fill-in-the-answer, true/false, drag-and-drop), button or text box.
- **FR-006**: The page builder for a theory lesson MUST offer text, images and groups, with the usual row arrangements, including side by side.
- **FR-007**: Regular lessons MUST behave exactly as before, with no change to their pages or elements.
- **FR-008**: Visitors MUST see a theory lesson as one scrollable page with the lesson title and description at the top, and MUST NOT see page counters or page navigation.
- **FR-009**: A theory lesson with an empty page MUST show a "no content yet" message to visitors.
- **FR-010**: The unit page MUST mark theory lessons with a visible "Teoría" label and keep the teacher-defined lesson order across both types.
- **FR-011**: Theory lessons MUST be reorderable, movable between units and deletable with the same rules as regular lessons.
- **FR-012**: The single page of a theory lesson MUST support long content; the maximum number of elements on it MUST be at least the same as for any other page.

### Key Entities

- **Lesson**: gains a type — *regular* (multi-page, may contain activities) or *theory* (exactly one page, no activities). Belongs to one unit, as today.
- **Theory page**: the single page of a theory lesson; holds only reading elements (text, images, groups) and no activities, buttons or text boxes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can create a theory lesson and start editing its page in under 1 minute, without creating a page manually.
- **SC-002**: 100% of theory lesson visits show the whole content on one page with zero page-navigation controls.
- **SC-003**: A theory page with 100 elements remains fully readable by scrolling on both phone and desktop screens, with no horizontal scrolling on phones.
- **SC-004**: 0 activities, buttons or text boxes can be stored in any theory lesson, through the builder or otherwise.
- **SC-005**: All existing lessons continue to behave identically after the feature is released.
- **SC-006**: A visitor can tell theory lessons from regular ones on the unit page at a glance.

## Assumptions

- "Separate lessons" means theory lessons are ordinary lessons within a unit, ordered together with regular lessons, not a different top-level concept.
- Lesson type is chosen at creation and cannot be changed afterwards, to avoid hiding or deleting existing pages and activities.
- Existing lessons are all regular.
- The existing per-page element limit (100) is considered sufficient for "a lot of information".
- The "Teoría" label wording follows the site's Spanish-first interface language.
- Saving per-student reading progress is out of scope; theory lessons are read-only content like other lessons.
- No new permissions: only the teacher manages lessons; reading stays public.
