# Feature Specification: Lesson Page Activities

**Feature Branch**: `069-page-activities`

**Created**: 2026-12-05

**Status**: Draft (reworked the same day: first built as a self-contained "choice question", now an **Actividad** whose answers are real Botón blocks)

**Input**: User description: "In the page builder, add the option to create an Activity on a page — the simplest one, where the student clicks the correct answer. Rename it to Actividad, and tie the answers to buttons created in the builder; it must have the same number of answers as buttons. An activity is a container of buttons."

## Clarifications

### Session 2026-12-05

- Q: How many correct answers can an activity have? → A: Exactly one; multi-answer would be a different activity type later.
- Q: After a wrong answer, may the student try again? → A: Yes, unlimited retries until the correct one is clicked; a wrong answer never reveals the correct one.
- Q: Should the teacher be able to add an explanation shown after answering? → A: Yes, optional (≤ 300 characters), shown only after a correct answer; never part of the public lesson data.
- Q: Should answering be recorded (progress, teacher visibility)? → A: No; nothing is stored and a reload resets the activity. Recording attempts is a later feature.
- Q: What is the activity's relation to the answer buttons? → A: The activity is a **container** (like a group) and the buttons created inside it are its answers, so "number of answers = number of buttons" holds by construction. Mark one button as correct.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher builds an activity on a lesson page (Priority: P1)

In the page builder the teacher adds an **activity** (button **Añadir actividad**) to a lesson page, in the same ordered, row-arranged content as the other blocks (top level only, never inside a group). She writes the question, then adds 2–4 answers: each answer is a normal Botón block created inside the activity (so it has its label, color and size). She marks one answer as correct and can add an optional explanation. She can reorder the answers, edit or delete any of them, try the activity right in the builder, and edit, arrange or delete the whole activity like any other block.

**Why this priority**: Without authoring there is nothing for students to answer.

**Independent Test**: On a page with a text block and an image, add an activity "¿Cómo se dice *dog*?", add three answers *perro*, *gato*, *pájaro*, mark *perro* correct, add an explanation, reload (everything persisted), and use the in-builder "Probar la actividad" preview.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** she adds an activity, **Then** it appears as its own row at the end with a placeholder question, no answers yet, and a notice that students cannot see it until it has at least 2 answers and a correct one.
2. **Given** an activity, **When** she clicks **Añadir respuesta**, **Then** a button is created inside it (default label "Respuesta N") and opened for editing; the activity holds at most 4 answers and further additions are refused with a clear message.
3. **Given** the answers of an activity, **When** she marks one as correct, **Then** it is tagged "Correcta" and exactly one answer is marked at any time.
4. **Given** an activity whose correct answer is deleted, or moved out of the activity, **Then** the activity has no correct answer any more and goes back to "not visible to students" until she marks another.
5. **Given** an activity with 2–4 answers and a correct one, **Then** the builder says it is visible to students and offers a clickable "Probar la actividad" preview that shows right/wrong without any server call.
6. **Given** the activity's question or explanation, **When** she edits them, **Then** a blank question or one over 300 characters, or an explanation over 300 characters, is refused with a clear message and nothing changes.
7. **Given** an activity, **When** she drags or moves it (up, down, beside other blocks), or deletes it after confirming, **Then** it behaves like any other block and a delete removes its answers too; it can never be put inside a group, and nothing but its own answer buttons can be put inside it.
8. **Given** a page at the block limit, **When** she adds an activity or an answer, **Then** it is refused with the usual limit message (an activity and each of its answers count as blocks).
9. **Given** a non-teacher user, **When** they try to create, edit, arrange or delete an activity or its answers, **Then** the action is refused.

---

### User Story 2 - Visitors answer the activity (Priority: P1)

A visitor reads a page and sees the activity: its question and the answer buttons the teacher created. Clicking an answer asks the server whether it is right and shows **¡Correcto!** or **Incorrecto**. After a wrong answer the visitor can try another one. After the right answer the buttons lock, the correct one is highlighted and the explanation (if any) appears. Nothing is stored; a reload resets the activity. An activity that is not complete (fewer than 2 answers or no correct one) is not shown to visitors at all. Pages without activities look exactly as before.

**Why this priority**: This is the activity itself.

**Independent Test**: Signed out, open the page, click a wrong answer (Incorrecto, others still clickable), click the right one (Correcto, locked, explanation shown), reload (reset). Inspect the page's JSON response and confirm the correct answer and the explanation are not in it.

**Acceptance Scenarios**:

1. **Given** a complete activity, **When** any visitor (signed in or not) opens the page, **Then** the question and the answer buttons appear in the teacher's order, with each button's own label, color and size.
2. **Given** an unanswered activity, **When** the visitor clicks a wrong answer, **Then** it is marked wrong with an "Incorrecto" message and the other answers stay clickable.
3. **Given** an unanswered activity, **When** the visitor clicks the right answer, **Then** it is marked right with "Correcto", all answers lock, and the explanation (if any) appears.
4. **Given** the page's data as delivered to a visitor, **Then** it contains neither which answer is correct nor the explanation; a wrong answer shows no explanation.
5. **Given** an incomplete activity, **Then** visitors do not see it and cannot check answers for it.
6. **Given** the check cannot reach the server, **When** the visitor clicks, **Then** a short "could not check, try again" message shows and the activity stays unanswered.
7. **Given** several activities on one page, **Then** each keeps its own state independently.
8. **Given** a narrow screen, **Then** the answers wrap and fit without horizontal scrolling.
9. **Given** keyboard or screen-reader use, **Then** answers are focusable buttons in a labelled group and the result is announced.
10. **Given** a page with no activities, **Then** it looks and behaves exactly as before.

---

### Edge Cases

- Question, explanation and button labels are plain text shown exactly as typed.
- Answer text is the button's label (1–40 characters, the existing button limit).
- The teacher edits an activity while a visitor has the page open: the next click is checked against the new content; a reload shows the current version.
- With only 2–4 answers anyone can find the right one by clicking through them. Accepted for ungraded practice; the answer is kept out of the page data, not protected from guessing. No rate limiting.
- A wrong answer never reveals which answer was correct, nor the explanation.
- A plain Botón outside an activity stays inert, as before.
- Deleting a page or lesson removes its activities and their answers.
- Existing "choice question" blocks created by the earlier iteration of this feature are converted automatically into activities with one button per option (labels cut to 40 characters).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add an activity in the page builder as part of the same ordered, row-arranged content as other blocks, at top level only.
- **FR-002**: An activity MAY have a question (plain text, 0–300 characters; it can also be asked in text blocks above), an optional explanation (plain text, 0–300), and 0–4 answers, each a Botón block that lives inside it. Exactly one answer is the correct one, chosen by the teacher.
- **FR-003**: An activity MUST contain only buttons; nothing else can be added or moved into it, and an activity can never be inside a group or another activity.
- **FR-004**: An activity MUST be visible and answerable by visitors only when it has at least 2 answers and a correct one; otherwise it is neither delivered to visitors nor checkable.
- **FR-005**: When the correct answer is deleted or moved out of the activity, the activity MUST lose its correct answer (and so become hidden from visitors).
- **FR-006**: The builder MUST show what is missing before students can see an activity, let the teacher reorder, edit, delete and mark answers, and offer a local, clickable preview.
- **FR-007**: The teacher MUST be able to reorder, arrange, edit and remove the activity like any other block, with removal requiring confirmation (it removes its answers); the activity and its answers count toward the page's block limit.
- **FR-008**: Invalid content (blank or over-long question, over-long explanation, a correct answer that is not one of the activity's buttons, more than 4 answers) MUST be refused with a clear message and leave existing data unchanged.
- **FR-009**: Visitors MUST be able to answer by clicking an answer button; each click MUST be checked by the server.
- **FR-010**: The correct answer and the explanation MUST NOT appear in the public lesson response; the check response MUST NOT reveal the correct answer on a wrong click and MUST return the explanation only on a correct one.
- **FR-011**: Checking MUST be available to everyone who can view the page (signed in or not) and MUST NOT store anything.
- **FR-012**: After a right answer the answers MUST lock and the explanation (if any) MUST appear; after a wrong answer the visitor MUST be able to try again, without limit. A failed check MUST leave the activity unanswered with a retry message.
- **FR-013**: Only the teacher MUST be able to create, edit, arrange or delete activities and their answers.
- **FR-014**: Pages without activities MUST look and behave exactly as before; a Botón outside an activity MUST stay inert.
- **FR-015**: The activity MUST be usable by keyboard, fit phones and desktops without horizontal scrolling, and announce its result to assistive technology.
- **FR-016**: Existing choice-question blocks MUST be converted into equivalent activities when this feature is deployed.

### Key Entities

- **Activity block**: a top-level container block of a lesson page. Attributes: question, optional explanation, which of its answers is correct, and its position/row. Its children are the answers.
- **Answer**: an ordinary Botón block whose parent is an activity; its label, color and size are the button's own.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build an activity with a question and 3 answers, mark the correct one, and see it saved in under 3 minutes.
- **SC-002**: In 100% of public lesson responses, no activity reveals its correct answer or its explanation.
- **SC-003**: A visitor sees a right/wrong result within one second of clicking an answer on a normal connection.
- **SC-004**: An activity with fewer than 2 answers or no correct one is never shown to visitors.
- **SC-005**: Existing pages with text, image, button, text-input and group blocks are unchanged, with zero regressions.
- **SC-006**: Reloading a page always returns every activity to its unanswered state.
