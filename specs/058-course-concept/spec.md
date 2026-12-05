# Feature Specification: Course Concept

**Feature Branch**: `058-course-concept`

**Created**: 2026-12-05

**Status**: Draft (revised 2026-12-05: fixed courses with built-in icons)

**Input**: User description: "Create the concept of Course. A course will contain multiple units. It's like an A1, A2, B1, B2 content. A course needs to have a name, a small logo which will be displayed on the website and it will contain multiple units inside of it. [...] Courses will be displayed to everybody using the website, not just students." Revised: "Generate 4 icons for A1, A2, B1, B2 and hardcode them. In the control panel, the teacher can only assign units to a course, not alter the course name/icon itself."

## Clarifications

### Session 2026-12-05

- Q: Where do courses appear on the site? → A: Landing page section plus a dedicated `/cursos` page, with the course logos also shown next to the main site logo.
- Q: What happens when a visitor clicks a course? → A: It opens a course page showing its name, logo and its list of units (empty until units exist).
- Q: Who defines the courses and their icons? (revision) → A: Nobody at runtime. There are exactly four fixed courses — A1, A2, B1, B2 — each with a built-in icon. The teacher cannot create, rename, reorder, delete or change the icon of a course; her only course-related action is assigning units to a course.
- Q: (superseded) Deleting a course that has units / uploading icons → A: No longer applicable, since courses cannot be created, edited or deleted.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Everyone sees the courses on the website (Priority: P1)

Any visitor — signed out, a registered user, or a student — sees the four courses (A1, A2, B1, B2), each with its icon and name, so they understand the levels Paula teaches.

**Why this priority**: Public display is the core purpose of the concept.

**Independent Test**: Visit the landing page section, `/cursos` and the header next to the main logo signed out, as a plain user and as a student; the same four courses with icons appear in all cases, in the order A1, A2, B1, B2.

**Acceptance Scenarios**:

1. **Given** any visitor, **When** they open the landing page or `/cursos`, **Then** they see A1, A2, B1, B2 in that order, each with its own icon and name.
2. **Given** a visitor on a wide screen, **When** any page loads, **Then** the four course icons appear next to the main site logo; on small screens the course names are listed in the mobile menu.
3. **Given** a visitor, **When** they click a course anywhere, **Then** they land on that course's page showing its name, icon and its units (a friendly empty message until units exist).
4. **Given** a visitor opens a course address that does not exist, **When** it loads, **Then** they see a friendly "not found" message.
5. **Given** the icons are shown, **When** the page is viewed on phone or desktop, **Then** they appear at a small, consistent size without distortion.

---

### User Story 2 - Courses cannot be altered by anyone (Priority: P1)

The set of courses, their names and icons are fixed. The control panel offers no way to create, rename, reorder, delete or re-icon a course, and the system refuses any such attempt.

**Why this priority**: It is the defining rule of the revised concept and protects the public structure of the site.

**Independent Test**: In the admin panel there is no course editing UI; no request to the server can change a course.

**Acceptance Scenarios**:

1. **Given** the teacher is in the control panel, **When** she looks for course management, **Then** there is no option to create, rename, reorder, delete or change the icon of a course.
2. **Given** anyone (including the teacher), **When** they attempt to modify a course through the server, **Then** the attempt is rejected and nothing changes.

---

### User Story 3 - Teacher assigns units to a course (Priority: P3, deferred)

Once the unit concept exists, the teacher can assign units to one of the four courses from the control panel, and they appear on that course's public page.

**Why this priority**: Depends on units, which do not exist yet. This feature only guarantees the courses are ready to receive them.

**Independent Test**: Not testable yet. For now verify only that a course with zero units displays correctly (the empty message).

**Acceptance Scenarios**:

1. **Given** a course with no units, **When** it is displayed, **Then** it behaves normally with an empty-units message.

---

### Edge Cases

- A course page for an unknown address shows a friendly not-found message, never an error screen.
- If the course list cannot be loaded, the landing section and header strip render nothing and the rest of the page keeps working; `/cursos` shows a short error message.
- Course names and icons never come from user input, so there is no upload, size or duplicate-name handling.
- Public visitors and the teacher alike cannot change courses (FR-005).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide exactly four courses — A1, A2, B1, B2 — each with a fixed name and a built-in icon distinct per level.
- **FR-002**: The system MUST display the courses in the fixed order A1, A2, B1, B2 everywhere.
- **FR-003**: The system MUST display all courses, with icon and name, to every visitor regardless of sign-in or role, in three places: a landing page section, a dedicated `/cursos` page, and the course icons shown next to the main site logo.
- **FR-004**: Every course shown publicly MUST be clickable and open a public course page showing its name, icon and the list of its units; until units exist the list shows a friendly empty message.
- **FR-005**: The system MUST NOT allow anyone, including the teacher, to create, rename, reorder, delete or change the icon of a course.
- **FR-006**: The control panel MUST NOT offer course management; the only course-related teacher action (assigning units to a course) is deferred until the unit concept exists.
- **FR-007**: The system MUST allow a course to exist with zero units, and the course model MUST be able to contain multiple units once the unit concept is introduced.
- **FR-008**: The icons MUST be shown at a small, consistent size and keep a usable layout on mobile and desktop.
- **FR-009**: The public course data MUST be readable without signing in and MUST contain no user data.

### Key Entities *(include if feature involves data)*

- **Course**: One of four fixed levels (A1, A2, B1, B2). Attributes: id, name, display order; its icon is built into the site. Will later contain many units; contains none today.
- **Unit** *(future, out of scope)*: A section of content assigned by the teacher to exactly one course.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of visitors — signed out, plain users and students — see the same four courses with their icons, in the same order, in all three places.
- **SC-002**: Every course is reachable in one click from every place it is shown.
- **SC-003**: 100% of attempts to change a course (by any user) are refused and the course list stays identical.
- **SC-004**: Icons display correctly (no distortion or broken images) on common phone and desktop screen sizes.
- **SC-005**: A failure to load courses never prevents any other page content or navigation from working.

## Assumptions

- The four levels are CEFR-style and never change at runtime; adding a level in the future is a code change, not a teacher action.
- Icons are generated once and shipped with the website (no uploads, no storage, no size/format rules for the teacher).
- Names are shown as-is (A1, A2, B1, B2) and are not translated.
- Exact visual treatment of the icons next to the main site logo (e.g. behavior on small screens) is a design decision made during implementation.
- Units do not exist yet; assigning units to a course (and any teacher UI for it) belongs to the future unit feature.
- Interface text follows the site's existing languages (Spanish, English, Romanian).
