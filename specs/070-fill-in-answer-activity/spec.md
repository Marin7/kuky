# Feature Specification: Fill-in-the-Answer Activity

**Feature Branch**: `070-fill-in-answer-activity`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Map the activity to fill in the answer to the new page builder for Lesson pages"

## Clarifications

### Session 2026-12-05

- Q: Which answer does this activity accept? → A (default): the teacher lists one or more accepted answers; a visitor's typed text is right if it matches any of them (see Assumptions for how matching works).
- Q: Does it follow the same rules as the existing click-the-answer activity? → A (default): yes — ungraded practice, nothing stored, unlimited retries, the correct answers and explanation never reach visitors before a right answer (or the explicit reveal below), public server-side check, teacher-only authoring.
- Q: How strictly are typed answers matched? → A: Ignore letter case and extra spaces only; accents and punctuation must match exactly (no per-activity switch). A teacher who wants to accept an unaccented spelling lists it as another accepted answer.
- Q: Where does the answer box appear relative to the question? → A: If the question contains a blank marker (`___`, three underscores), the box replaces the first marker inline in the sentence; otherwise the box sits below the question. The Comprobar button always follows the question/box.
- Q: Can a stuck visitor see the solution? → A: Yes, after 3 wrong tries in the current visit a **Mostrar respuesta** button appears; it reveals the first accepted answer (teacher's order) and the explanation, locks the box and does not count as a right answer. Before that, nothing is revealed.
- Q: How many accepted answers may one activity have? → A: 1–5 (each 1–100 characters); a sixth is refused.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a fill-in-the-answer activity to a lesson page (Priority: P1)

In the page builder the teacher adds a **fill-in-the-answer activity** (a second kind of activity next to the existing click-the-answer one) to a lesson page, in the same ordered, row-arranged content as the other blocks (top level only, never inside a group). She writes the question or sentence to complete (for example "Yo ___ estudiante" or "¿Cómo se dice *dog* en español?"), then enters the accepted answer — one or several alternatives, such as "perro" and "can". She can add an optional explanation shown after a right answer. She can try it in the builder, and edit, arrange or delete it like any other block.

**Why this priority**: Without authoring there is nothing for students to type an answer to; this is the activity itself.

**Independent Test**: On a page with a text block, add a fill-in activity with the question "Yo ___ estudiante", accepted answers "soy", add an explanation, reload (everything persisted), and use the in-builder preview to type "soy" (right) and "estoy" (wrong).

**Acceptance Scenarios**:

1. **Given** the page builder, **When** she adds a fill-in-the-answer activity, **Then** it appears as its own row at the end with a placeholder question, no accepted answers yet, and a notice that visitors cannot see it until it has at least one accepted answer.
2. **Given** a fill-in activity, **When** she edits the question, the accepted answers (1–5, each 1–100 characters) or the explanation (0–300), **Then** the changes persist after reload; a blank/over-long question, no accepted answer, a blank or over-long answer, more than 5 answers, or an over-long explanation is refused with a clear message and nothing changes.
3. **Given** two accepted answers that only differ by letter case or surrounding spaces, **When** she saves, **Then** they are treated as the same answer and stored once.
4. **Given** a complete activity, **Then** the builder says it is visible to visitors and offers a "Probar la actividad" preview that checks locally, with no server call.
5. **Given** a fill-in activity, **When** she moves it (up, down, beside other blocks) or deletes it after confirming, **Then** it behaves like any other block; it can never be placed inside a group or another activity.
6. **Given** a page at the block limit, **When** she adds the activity, **Then** it is refused with the usual limit message.
7. **Given** a non-teacher user, **When** they try to create, edit, arrange or delete it, **Then** the action is refused.

---

### User Story 2 - Visitors type their answer and get checked (Priority: P1)

A visitor reads a page and sees the question, a single-line answer box and a **Comprobar** button. After typing and pressing the button (or Enter) the server checks the text and the page shows **¡Correcto!** or **Incorrecto**. After a wrong answer the visitor can edit and try again, without limit. After a right answer the box locks and the explanation (if any) appears. Nothing is stored; a reload resets the activity. An incomplete activity is not shown to visitors at all. Pages without fill-in activities look exactly as before.

**Why this priority**: This is the learner-facing value.

**Independent Test**: Signed out, open the page, submit an empty box (asked to type something, no check), type a wrong answer (Incorrecto, box still editable), type the right one with different capitalisation and extra spaces (Correcto, locked, explanation shown), reload (reset). Inspect the page's JSON response and confirm neither the accepted answers nor the explanation are in it.

**Acceptance Scenarios**:

1. **Given** a complete activity, **When** any visitor (signed in or not) opens the page, **Then** the question, an answer box and a Comprobar button appear: the box replaces the first `___` in the question when there is one (only that first marker; any later ones show as typed), otherwise it sits below the question.
2. **Given** an empty or whitespace-only box, **When** the visitor presses Comprobar, **Then** nothing is checked and a short "write your answer" hint shows.
3. **Given** an unanswered activity, **When** the visitor submits a wrong answer, **Then** "Incorrecto" shows, nothing about the right answer is revealed, and the box stays editable.
3a. **Given** three wrong submissions in the current visit, **Then** a **Mostrar respuesta** button appears; pressing it shows the first accepted answer and the explanation (if any), locks the box and marks the activity as solved-by-reveal (not "Correcto"). The wrong-try count is kept only on the page and resets on reload.
4. **Given** an unanswered activity, **When** the visitor submits any accepted answer (ignoring letter case and extra spaces), **Then** "Correcto" shows, the box locks, and the explanation (if any) appears.
5. **Given** the page's data as delivered to a visitor, **Then** it contains neither the accepted answers nor the explanation; a wrong answer shows no explanation.
6. **Given** an incomplete activity, **Then** visitors do not see it and cannot check answers for it.
7. **Given** the check cannot reach the server, **Then** a short "could not check, try again" message shows, the typed text is kept and the activity stays unanswered.
8. **Given** several activities (of either kind) on one page, **Then** each keeps its own state independently.
9. **Given** a narrow screen, **Then** the box and button fit without horizontal scrolling.
10. **Given** keyboard or screen-reader use, **Then** the box is labelled by the question, Enter submits, and the result is announced.
11. **Given** a page with no fill-in activities, **Then** it looks and behaves exactly as before, including existing click-the-answer activities and plain text inputs.

---

### Edge Cases

- Question, explanation and accepted answers are plain text shown exactly as typed; only the first `___` of the question is turned into the answer box (also when it starts or ends the question).
- Typed text longer than the longest allowed answer is simply wrong (never an error that hints at the answer length).
- Accents and punctuation are significant: "esta" does not match "está".
- The teacher edits the activity while a visitor has the page open: the next check uses the new content.
- Guessing is possible (open-ended answers are harder than 2–4 buttons, but there is no rate limiting); the accepted answers are kept out of the page data, not protected from brute force. Accepted for ungraded practice.
- The "3 wrong tries" gate for **Mostrar respuesta** is a page behaviour, not a server guarantee: nothing is stored, so anyone calling the reveal request directly can get the solution. Accepted for ungraded practice.
- Empty submissions and failed checks do not count as wrong tries.
- A plain text input outside an activity stays unchanged (typed text is not checked or stored).
- Deleting a page or lesson removes its fill-in activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a fill-in-the-answer activity in the page builder as part of the same ordered, row-arranged content as other blocks, at top level only.
- **FR-002**: The activity MUST have a question (plain text, 1–300 characters), 1–5 accepted answers (plain text, 1–100 characters each, duplicates ignoring case/spacing stored once) and an optional explanation (plain text, 0–300).
- **FR-003**: An activity MUST be visible and answerable by visitors only when it has at least one accepted answer; otherwise it is neither delivered to visitors, checkable nor revealable.
- **FR-003a**: Visitors MUST see the answer box in place of the first `___` marker of the question when it has one, otherwise below the question; the builder preview MUST show the same.
- **FR-004**: The builder MUST show what is missing before visitors can see an activity and offer a local, typeable preview.
- **FR-005**: The teacher MUST be able to reorder, arrange, edit and remove the activity like any other block, removal requiring confirmation; it counts toward the page's block limit.
- **FR-006**: Invalid content MUST be refused with a clear message and leave existing data unchanged.
- **FR-007**: Visitors MUST be able to type an answer and submit it; each submission MUST be checked by the server.
- **FR-008**: A submission is right when, after trimming and collapsing repeated spaces and ignoring letter case, it equals an accepted answer processed the same way; accents and punctuation count.
- **FR-009**: The accepted answers and the explanation MUST NOT appear in the public lesson response; a wrong result MUST NOT reveal any accepted answer or the explanation; a right result returns the explanation only when one exists. They are given out only by an explicit reveal request (FR-011a).
- **FR-010**: Checking MUST be available to everyone who can view the page (signed in or not) and MUST NOT store anything.
- **FR-011**: After a right answer the box MUST lock and the explanation (if any) appear; after a wrong answer the visitor MUST be able to retry without limit; a failed check MUST keep the typed text and leave the activity unanswered.
- **FR-011a**: After 3 wrong submissions in the current visit the page MUST offer **Mostrar respuesta**; it MUST return only the first accepted answer (teacher's order) and the explanation, lock the box, and not present the result as a right answer. The reveal MUST be public, store nothing and be refused for incomplete activities; a failed reveal MUST leave the activity as it was.
- **FR-012**: Only the teacher MUST be able to create, edit, arrange or delete fill-in activities.
- **FR-013**: Existing pages and existing block types (text, image, button, text input, group, click-the-answer activity) MUST be unchanged.
- **FR-014**: The activity MUST be usable by keyboard, fit phones and desktops without horizontal scrolling, and announce its result to assistive technology.

### Key Entities

- **Fill-in-the-answer activity**: a top-level block of a lesson page. Attributes: question, accepted answers (1–5), optional explanation, position/row.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build a fill-in activity with a question, one accepted answer and an explanation, and see it saved, in under 2 minutes.
- **SC-002**: In 100% of public lesson responses, no fill-in activity reveals its accepted answers or its explanation, and no wrong check result ever does.
- **SC-003**: A visitor sees a right/wrong result within one second of submitting on a normal connection.
- **SC-004**: An activity with no accepted answer is never shown to visitors.
- **SC-005**: A correct answer typed with different capitalisation or extra spaces is accepted in 100% of cases.
- **SC-006**: Existing pages are unchanged, with zero regressions; reloading always returns every activity to its unanswered state.

## Assumptions

- Teacher-authored ungraded practice only: no attempts, scores or progress are stored (the same as the click-the-answer activity); recording is a later feature.
- Single-line answer only; one answer box per activity, even if the question contains several `___` (multiple blanks, hints and numeric tolerance are out of scope).
- Accent-sensitive matching, because accents are part of correct Spanish spelling for these students.
- The question text is the only prompt shown; longer instructions can live in text blocks above.
- The existing page-block limit, row arrangement, teacher-only management and public read rules apply unchanged.
