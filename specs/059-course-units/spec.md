# Feature Specification: Course Units

**Feature Branch**: `059-course-units`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Create the concept of Units. A course will contain multiple units. Each unit will contain lessons which will be created in the next prompt. For now, each unit will have a title and a short description. In the future, we will track the progress of each student inside a unit. In the control panel, I want to be able to create units and attach them to an existing course."

## Clarifications

### Session 2026-12-05

- Q: Who can see a course's units? → A: Everyone, including signed-out visitors (title and short description only).
- Q: What happens when the teacher deletes a unit? → A: Hard delete after explicit confirmation; to be revisited when lessons and progress exist.
- Q: Is the short description required? → A: Yes, both title and description are required.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher creates a unit inside a course (Priority: P1)

Paula opens the control panel, picks one of the existing courses (A1, A2, B1, B2), and creates a new unit by entering a title and a short description. The unit is saved and belongs to that course from the moment it is created.

**Why this priority**: Without the ability to create units, nothing else in the feature exists. It is the core value and an MVP on its own.

**Independent Test**: In the control panel, create a unit with a title and description under a chosen course, then confirm it appears in that course's unit list.

**Acceptance Scenarios**:

1. **Given** the teacher is in the control panel and courses exist, **When** she chooses a course and submits a unit with a title and short description, **Then** the unit is saved and listed under that course.
2. **Given** the teacher submits a unit with an empty title, **When** she saves, **Then** the unit is not created and she sees a clear message that the title is required (likewise for an empty description).
3. **Given** a course already has units, **When** the teacher creates another unit in it, **Then** the new unit appears after the existing ones.

---

### User Story 2 - Teacher manages existing units (Priority: P2)

Paula can review the units of each course in the control panel, edit a unit's title or description, reorder units within a course, and delete a unit she no longer wants. Units can also be moved to a different course.

**Why this priority**: Creation alone is fragile: typos, ordering and mistakes need fixing. It is needed for day-to-day use but the feature already delivers value without it.

**Independent Test**: With several units in a course, edit one, reorder two, and delete one; confirm each change is reflected in the list.

**Acceptance Scenarios**:

1. **Given** a unit exists, **When** the teacher edits its title or description and saves, **Then** the updated values are shown everywhere the unit appears.
2. **Given** a course has several units, **When** the teacher changes their order, **Then** the new order is kept and shown consistently.
3. **Given** a unit exists, **When** the teacher deletes it after confirming, **Then** it no longer appears in the course.
4. **Given** a unit exists in one course, **When** the teacher attaches it to a different course, **Then** it is listed only under the new course.

---

### User Story 3 - Visitors see a course's units (Priority: P3)

Anyone visiting a course page (signed in or not) sees the course's units in order, each with its title and short description, replacing the current empty list.

**Why this priority**: It makes the work visible to students, but the teacher-facing creation tool is the prerequisite.

**Independent Test**: Create units in a course, then open that course's public page signed out and confirm they are shown in order with title and description.

**Acceptance Scenarios**:

1. **Given** a course has units, **When** a visitor opens its page, **Then** the units are listed in order with title and short description.
2. **Given** a course has no units, **When** a visitor opens its page, **Then** a friendly empty state is shown.

---

### Edge Cases

- Titles or descriptions that are too long are rejected with a clear message rather than silently truncated.
- Two units with the same title in the same course are rejected; the same title in different courses is allowed.
- Title and description are both required; a whitespace-only description is treated as empty.
- Whitespace-only titles are treated as empty.
- Deleting a unit leaves the remaining units in a consistent order with no gaps visible to users.
- Moving a unit to another course places it last in that course.
- Courses themselves remain a fixed set; units cannot exist without a course.
- Two simultaneous edits by the teacher (e.g., two browser tabs) must not produce duplicate or conflicting ordering.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST support a Unit that belongs to exactly one existing course, while a course may have many units.
- **FR-002**: Each unit MUST have a title and a short description, both required.
- **FR-003**: The teacher MUST be able to create a unit from the control panel by selecting an existing course and entering a title and description.
- **FR-004**: The system MUST reject units whose title or description is empty or whitespace-only, and titles or descriptions exceeding the defined length limits, with a clear message.
- **FR-005**: The system MUST NOT allow two units with the same title (case-insensitive) within the same course.
- **FR-006**: The teacher MUST be able to view all units of each course in the control panel.
- **FR-007**: The teacher MUST be able to edit a unit's title and description.
- **FR-008**: The teacher MUST be able to reorder units within a course; new units are added at the end.
- **FR-009**: The teacher MUST be able to attach an existing unit to a different course.
- **FR-010**: The teacher MUST be able to permanently delete a unit after an explicit confirmation (hard delete; no soft-delete or archive state in this version).
- **FR-011**: Only the teacher (admin) MUST be able to create, edit, reorder, move, or delete units; other users have read-only access.
- **FR-012**: The public course page MUST be visible to everyone, signed in or not, and MUST list the course's units in order with title and short description, with an empty state when there are none.
- **FR-013**: Each unit MUST have a stable unique identity so that lessons (next feature) and per-student progress (future feature) can be attached to it later.
- **FR-014**: The existing fixed set of courses (A1, A2, B1, B2) MUST remain unchanged; this feature adds no way to create, rename, or delete courses.

### Key Entities *(include if feature involves data)*

- **Unit**: A thematic block of a course. Attributes: title, short description, position within its course, owning course. Will later contain lessons and be the target of student progress tracking.
- **Course**: One of the four fixed levels (A1–B2). Now has an ordered collection of units (previously always empty).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can create a unit in a chosen course in under 1 minute, from opening the control panel.
- **SC-002**: 100% of created units appear under the correct course on the public course page in the order set by the teacher.
- **SC-003**: Invalid input (empty title or description, over-length text, duplicate title in the same course) is rejected 100% of the time with a message the teacher understands without help.
- **SC-004**: A course with 30 units still shows its full list to visitors without noticeable delay (under 2 seconds).
- **SC-005**: Non-teacher users can never create, change, or delete a unit.

## Assumptions

- Course set stays fixed (A1, A2, B1, B2); no course management is introduced.
- Description is required and limited to a short text (about 300 characters); title limited to about 100 characters.
- Lessons, unit content, and student progress tracking are out of scope; this feature only lays the unit foundation (identity and course relationship) they will build on.
- Units are visible to everyone on the public course page, consistent with courses being public; there is no draft/unpublished state in this version.
- Deleting a unit is permitted since no lessons or progress exist yet; this rule will be revisited when lessons are added.
- Existing admin authentication and the control panel are reused.
