# Feature Specification: Unit Lessons

**Feature Branch**: `060-course-lessons`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Create the concept of Lesson. A lesson will be attached to a course. Each course will have a number of lessons displayed on a separate page. Each lesson will have for now a title and a description. In the control panel there will be a separate tab for lessons from which the teacher can set a title + description and can attach a lesson to a course. In a separate prompt I will enhance this with a proper page builder for each slide inside the lesson" (corrected during clarification: lessons attach to a unit, not directly to a course)

## Clarifications

### Session 2026-12-05

- Q: How do lessons relate to units? → A: A lesson belongs to exactly one unit (not directly to a course); its course is the unit's course. The original wording "attach a lesson to a course" is superseded.
- Q: What happens when the teacher deletes a unit that still has lessons? → A: The delete is blocked with a clear message until its lessons are moved or deleted; empty units delete as before.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher creates a lesson inside a unit (Priority: P1)

Paula opens the control panel, goes to the new **Lessons** tab, and creates a lesson by entering a title and a description and choosing the unit it belongs to (units are chosen within their course, e.g. A1 → "Unit 3"). The lesson is saved and belongs to that unit from the moment it is created.

**Why this priority**: Without the ability to create lessons, nothing else exists. It is the core value and an MVP on its own.

**Independent Test**: In the Lessons tab, create a lesson with a title, description and a chosen unit, then confirm it appears in that unit's lesson list.

**Acceptance Scenarios**:

1. **Given** the teacher is in the Lessons tab and units exist, **When** she enters a title and description, picks a unit and saves, **Then** the lesson is saved and listed under that unit.
2. **Given** the teacher submits a lesson with an empty title or empty description, **When** she saves, **Then** the lesson is not created and she sees a clear message saying which field is required.
3. **Given** the teacher submits a lesson without choosing a unit, **When** she saves, **Then** the lesson is not created and she is told a unit is required.
4. **Given** a unit already has lessons, **When** the teacher creates another lesson in it, **Then** the new lesson appears after the existing ones.
5. **Given** no units exist yet, **When** the teacher opens the Lessons tab, **Then** she is told units must be created first and is pointed to the Units tab.

---

### User Story 2 - Teacher manages existing lessons (Priority: P2)

Paula can review all lessons grouped by course and unit in the Lessons tab, edit a lesson's title or description, reorder lessons within a unit, move a lesson to a different unit (in the same or another course), and delete a lesson she no longer wants.

**Why this priority**: Creation alone is fragile: typos, ordering and mistakes need fixing. It is needed for day-to-day use but the feature already delivers value without it.

**Independent Test**: With several lessons in a unit, edit one, reorder two, move one to another unit and delete one; confirm each change is reflected in the lists.

**Acceptance Scenarios**:

1. **Given** a lesson exists, **When** the teacher edits its title or description and saves, **Then** the updated values are shown everywhere the lesson appears.
2. **Given** a unit has several lessons, **When** the teacher changes their order, **Then** the new order is kept and shown consistently, including to visitors.
3. **Given** a lesson exists in one unit, **When** the teacher attaches it to a different unit, **Then** it is listed only under the new unit, after that unit's existing lessons.
4. **Given** a lesson exists, **When** the teacher deletes it after explicit confirmation, **Then** it no longer appears anywhere.

---

### User Story 3 - Visitors browse a unit's lessons on a separate page (Priority: P3)

Anyone (signed in or not) can open a dedicated page for a unit and see its lessons in order, each with its title and description. The course page links each unit to its lessons page.

**Why this priority**: It makes the work visible to students, but the teacher-facing tool is the prerequisite.

**Independent Test**: Create lessons in a unit, then open that unit's lessons page signed out and confirm they are shown in order with title and description, and that the course page links to it.

**Acceptance Scenarios**:

1. **Given** a unit has lessons, **When** a visitor opens its lessons page, **Then** the lessons are listed in order with title and description.
2. **Given** a unit has no lessons, **When** a visitor opens its lessons page, **Then** a friendly empty state is shown.
3. **Given** a visitor is on a course page, **When** they follow a unit's link, **Then** they reach that unit's lessons page and can return to the course page.
4. **Given** a visitor opens the lessons page of a unit that does not exist, **Then** they see the same not-found experience as for an unknown course.

---

### Edge Cases

- Titles or descriptions that are too long are rejected with a clear message rather than silently truncated.
- Whitespace-only titles or descriptions are treated as empty.
- Two lessons with the same title in the same unit are rejected; the same title in different units is allowed.
- Deleting or moving a lesson leaves the remaining lessons in a consistent order with no gaps visible to users.
- A lesson cannot exist without a unit; its course is always the course of its unit.
- Moving a unit to another course carries its lessons along.
- Two simultaneous edits by the teacher (e.g., two browser tabs) must not produce duplicate or conflicting ordering.
- Deleting a unit that still contains lessons is blocked with a clear message ("move or delete its lessons first"); the unit and its lessons stay untouched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST support a Lesson that belongs to exactly one existing unit, while a unit may have many lessons; a lesson's course is that of its unit.
- **FR-002**: Each lesson MUST have a title and a description, both required.
- **FR-003**: The control panel MUST have a separate **Lessons** tab from which the teacher manages lessons.
- **FR-004**: The teacher MUST be able to create a lesson from that tab by entering a title and description and selecting the unit it belongs to.
- **FR-005**: The system MUST reject lessons whose title or description is empty or whitespace-only, that have no unit, or that exceed the defined length limits, with a clear message.
- **FR-006**: The system MUST NOT allow two lessons with the same title (case-insensitive) within the same unit.
- **FR-007**: The teacher MUST be able to view all lessons, grouped by course and unit, in the Lessons tab.
- **FR-008**: The teacher MUST be able to edit a lesson's title and description.
- **FR-009**: The teacher MUST be able to reorder lessons within a unit; new lessons are added at the end.
- **FR-010**: The teacher MUST be able to attach an existing lesson to a different unit, in the same or another course; it is placed last in the new unit.
- **FR-011**: The teacher MUST be able to permanently delete a lesson after an explicit confirmation (no soft-delete or archive state in this version).
- **FR-012**: Only the teacher (admin) MUST be able to create, edit, reorder, move or delete lessons; other users have read-only access.
- **FR-013**: Each unit MUST have a separate public lessons page, visible to everyone, listing its lessons in order with title and description, with an empty state when there are none.
- **FR-014**: The course page MUST link each unit to its lessons page, and the lessons page MUST link back to the course.
- **FR-015**: Each lesson MUST have a stable unique identity so that slide content (a future feature) can be attached to it later.
- **FR-016**: The existing fixed set of courses (A1, A2, B1, B2) MUST remain unchanged, and existing unit behaviour is preserved except where lessons require otherwise.
- **FR-017**: The system MUST refuse to delete a unit that still contains lessons, with a clear message telling the teacher to move or delete its lessons first; units with no lessons delete as before.

### Key Entities *(include if feature involves data)*

- **Lesson**: A teaching session belonging to a unit. Attributes: title, description, position within its unit, owning unit. Will later contain slides authored with a page builder.
- **Unit**: Existing thematic block of a course. Now also has an ordered collection of lessons.
- **Course**: One of the four fixed levels (A1–B2). Reaches its lessons through its units.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can create a lesson in a chosen unit in under 1 minute from opening the control panel.
- **SC-002**: 100% of created lessons appear under the correct unit on its public lessons page in the order set by the teacher.
- **SC-003**: Invalid input (empty title or description, missing unit, over-length text, duplicate title in the same unit) is rejected 100% of the time with a message the teacher understands without help.
- **SC-004**: A unit with 50 lessons still shows its full list to visitors in under 2 seconds.
- **SC-005**: Non-teacher users can never create, change or delete a lesson.
- **SC-006**: A visitor can get from a course page to a unit's lessons list in one click.

## Assumptions

- Lessons attach to a unit, which already belongs to a course (see Clarifications); no direct lesson-to-course link exists.
- The course set stays fixed (A1, A2, B1, B2); no course management is introduced.
- Title is limited to about 100 characters and description to about 300 characters, matching units.
- Lessons are visible to everyone on the public unit lessons page, consistent with courses and units being public; there is no draft/unpublished state in this version.
- Deleting a lesson is a hard delete, since no slides or student progress exist yet; this will be revisited when slide content is added.
- Slides, the page builder, lesson content and student progress are out of scope; this feature only lays the lesson foundation (identity, unit relationship, listing).
- The existing admin authentication and control panel are reused.
