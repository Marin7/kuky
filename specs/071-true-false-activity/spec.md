# Feature Specification: True/False Activity

**Feature Branch**: `071-true-false-activity`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Map the activity for true/false to the new page builder for Lesson pages"

## Clarifications

### Session 2026-12-05

- Q: What is "the true/false activity"? → A: The true/false question type teachers already use in homework (a statement the student marks Verdadero or Falso), brought into the lesson page builder as a third kind of activity next to click-the-answer and fill-in-the-answer.
- Q: Does it follow the same rules as the other page activities? → A (default): yes — ungraded practice, nothing stored, unlimited retries, the correct value and explanation never reach visitors before a right answer, public server-side check, teacher-only authoring, top level only (never inside a group), counts toward the page's block limit.
- Q: Is it one statement or several? → A (default): one statement per activity; a teacher who wants several adds several activities.
- Q: Which language do the true/false buttons and result messages use? → A: The visitor's chosen site language, using the same labels as homework true/false (e.g. Spanish Verdadero/Falso, Romanian Adevărat/Fals); the teacher does not pick a label language.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a true/false activity to a lesson page (Priority: P1)

In the page builder the teacher adds a **true/false activity** to a lesson page, in the same ordered, row-arranged content as other blocks (top level only). She writes a statement (for example "«Perro» significa *dog*"), marks whether it is true or false, and may add an optional explanation shown after a right answer. She can try it in the builder, and edit, arrange or delete it like any other block.

**Why this priority**: Without authoring there is nothing for visitors to answer.

**Independent Test**: Add an activity with the statement "Madrid es la capital de España", mark it Verdadero, add an explanation, reload (all persisted), and in the builder preview choose Verdadero (right) and Falso (wrong).

**Acceptance Scenarios**:

1. **Given** the page builder, **When** she adds a true/false activity, **Then** it appears as its own row at the end with a placeholder statement, no correct value chosen yet, and a notice that visitors cannot see it until she marks it true or false.
2. **Given** an activity, **When** she edits the statement (1–300 characters), the correct value or the explanation (0–300), **Then** the changes persist after reload; a blank or over-long statement, or an over-long explanation, is refused with a clear message and nothing changes.
3. **Given** a complete activity (statement and correct value), **Then** the builder says it is visible to visitors and offers a "Probar la actividad" preview that checks locally, with no server call.
4. **Given** an activity, **When** she moves it (up, down, beside other blocks) or deletes it after confirming, **Then** it behaves like any other block; it can never be placed inside a group or another activity.
5. **Given** a page at the block limit, **When** she adds the activity, **Then** it is refused with the usual limit message.
6. **Given** a non-teacher user, **When** they try to create, edit, arrange or delete it, **Then** the action is refused.

---

### User Story 2 - Visitors answer true or false and get checked (Priority: P1)

A visitor sees the statement with two buttons, **Verdadero** and **Falso**. After choosing one, the server checks it and the page shows **¡Correcto!** or **Incorrecto**. After a wrong answer the visitor can choose again, without limit. After a right answer the buttons lock and the explanation (if any) appears. Nothing is stored; a reload resets the activity. An incomplete activity is not shown to visitors. Pages without true/false activities look exactly as before.

**Why this priority**: This is the learner-facing value.

**Independent Test**: Signed out, open the page, choose the wrong value (Incorrecto, still choosable), choose the right one (Correcto, locked, explanation shown), reload (reset). Inspect the page's data and confirm neither the correct value nor the explanation is in it.

**Acceptance Scenarios**:

1. **Given** a complete activity, **When** any visitor (signed in or not) opens the page, **Then** the statement and the two buttons Verdadero / Falso appear.
2. **Given** an unanswered activity, **When** the visitor chooses the wrong value, **Then** "Incorrecto" shows, nothing about the right answer or the explanation is revealed, and both buttons stay available.
3. **Given** an unanswered activity, **When** the visitor chooses the right value, **Then** "Correcto" shows, the buttons lock, the chosen one is marked, and the explanation (if any) appears.
4. **Given** the page's data as delivered to a visitor, **Then** it contains neither the correct value nor the explanation.
5. **Given** an incomplete activity, **Then** visitors do not see it and cannot check answers for it.
6. **Given** the check cannot reach the server, **Then** a short "could not check, try again" message shows and the activity stays unanswered.
7. **Given** several activities (of any kind) on one page, **Then** each keeps its own state independently.
8. **Given** a narrow screen, **Then** the statement and buttons fit without horizontal scrolling.
9. **Given** keyboard or screen-reader use, **Then** both buttons are reachable and the result is announced.
10. **Given** a page with no true/false activities, **Then** it looks and behaves exactly as before, including existing activities.

---

### Edge Cases

- Statement and explanation are plain text shown exactly as typed.
- A statement with no correct value chosen is a draft: not delivered, not checkable.
- The teacher edits the activity while a visitor has the page open: the next check uses the new content.
- With only two options, guessing always succeeds within two tries; accepted for ungraded practice.
- Failed checks do not change the activity's state.
- Existing homework true/false questions and their grading are unaffected.
- Deleting a page or lesson removes its true/false activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a true/false activity in the page builder as part of the same ordered, row-arranged content as other blocks, at top level only.
- **FR-002**: The activity MUST have a statement (plain text, 1–300 characters), a correct value (true or false) and an optional explanation (plain text, 0–300).
- **FR-003**: An activity MUST be visible and answerable by visitors only when a correct value is set; otherwise it is neither delivered to visitors nor checkable.
- **FR-004**: The builder MUST show what is missing before visitors can see an activity and offer a local preview.
- **FR-005**: The teacher MUST be able to reorder, arrange, edit and remove the activity like any other block, removal requiring confirmation; it counts toward the page's block limit.
- **FR-006**: Invalid content MUST be refused with a clear message and leave existing data unchanged.
- **FR-007**: Visitors MUST be able to choose Verdadero or Falso; each choice MUST be checked by the server.
- **FR-008**: The correct value and the explanation MUST NOT appear in the public lesson response; a wrong result MUST NOT reveal either; a right result returns the explanation only when one exists.
- **FR-009**: Checking MUST be available to everyone who can view the page (signed in or not) and MUST NOT store anything.
- **FR-010**: After a right answer the buttons MUST lock and the explanation (if any) appear; after a wrong answer the visitor MUST be able to choose again without limit; a failed check MUST leave the activity unanswered.
- **FR-011**: Only the teacher MUST be able to create, edit, arrange or delete true/false activities.
- **FR-012**: Existing pages, existing block types and homework true/false questions MUST be unchanged.
- **FR-013**: The activity MUST be usable by keyboard, fit phones and desktops without horizontal scrolling, and announce its result to assistive technology.
- **FR-014**: The two answer buttons and the right/wrong result messages MUST appear in the visitor's chosen site language, using the same wording as homework true/false questions; the teacher cannot override the label language. The statement and explanation are shown exactly as the teacher wrote them.

### Key Entities

- **True/false activity**: a top-level block of a lesson page. Attributes: statement, correct value (true/false), optional explanation, position/row.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build a true/false activity with a statement, correct value and explanation, and see it saved, in under 1 minute.
- **SC-002**: In 100% of public lesson responses, no true/false activity reveals its correct value or explanation, and no wrong result ever does.
- **SC-003**: A visitor sees a right/wrong result within one second of choosing on a normal connection.
- **SC-004**: An activity without a correct value is never shown to visitors.
- **SC-005**: Existing pages are unchanged, with zero regressions; reloading always returns every activity to its unanswered state.

## Assumptions

- Teacher-authored ungraded practice only: no attempts, scores or progress are stored, same as the other page activities.
- One statement per activity; no "not stated"/third option.
- The statement is the only prompt shown; longer instructions can live in text blocks above.
- The existing page-block limit, row arrangement, teacher-only management and public read rules apply unchanged.

