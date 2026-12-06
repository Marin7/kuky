# Feature Specification: Lesson Page Choice Questions

**Feature Branch**: `069-choice-question-blocks`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Map an activity onto a lesson's pages: a text, a photo, and a question where the student clicks one of 3 buttons representing the correct answer. Option B: the correct answer is checked by the server and never sent to visitors; nothing is stored."

## Assumptions made (not yet confirmed with the teacher)

- Retries are unlimited: a wrong answer can be followed by another click.
- Exactly one option is correct.
- No explanation text after answering (a later addition).
- Nothing is recorded: no attempts, no progress, no teacher visibility (that is a later "activities" feature).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a choice question to a lesson page (Priority: P1)

In the page builder the teacher adds a **choice question** block in the same ordered, row-arranged content as text, image, button and text-input blocks (and inside groups). She writes the question, gives it 2–4 answer options and marks which one is correct. She sees a live preview that behaves like the real thing, and can edit, arrange and remove it like any other block.

**Why this priority**: Without authoring there is nothing for students to answer.

**Independent Test**: On a page with a text block and an image, add a question "¿Cómo se dice *dog*?" with options *perro*, *gato*, *pájaro*, mark *perro* correct, save, reload, and confirm everything persisted and the preview lets her click options and shows right/wrong.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** she adds a choice question, **Then** a block appears as its own row at the end with defaults (a placeholder question, two options, the first marked correct) and opens in its editor.
2. **Given** the editor, **When** she changes the question, option texts, number of options (2–4) or the correct option, **Then** the preview updates immediately.
3. **Given** a question being edited, **When** she saves, **Then** the content is stored and identical after reload.
4. **Given** a blank question, a blank option, fewer than 2 or more than 4 options, duplicate option texts, or no correct option, **When** she saves, **Then** saving is refused with a clear message and nothing changes.
5. **Given** a question block, **When** she arranges it (side by side, into/out of a group) or deletes it after confirming, **Then** it behaves like any other block and keeps its settings.
6. **Given** a page already at the block limit, **When** she adds a question, **Then** it is refused with the usual limit message.
7. **Given** a non-teacher user, **When** they try to create, edit, arrange or delete a question, **Then** the action is refused.
8. **Given** the builder preview, **When** she clicks an option, **Then** it shows right/wrong immediately without a server call, because the teacher already knows the answer.

---

### User Story 2 - Visitors answer the question on the lesson page (Priority: P1)

A visitor reads a page (text, photo, …) and sees the question with its options as buttons. Clicking an option asks the server whether it is right and shows **Correcto** or **Incorrecto**. After a wrong answer the visitor can try another option. After the right answer the options lock and the correct one is highlighted. Nothing is stored, and a reload resets the question. Pages without questions look exactly as before.

**Why this priority**: This is the activity itself.

**Independent Test**: Signed out, open the page, click a wrong option (see Incorrecto, others still clickable), click the right one (see Correcto, all options locked), reload (question reset). Inspect the page's JSON response and confirm the correct option is not in it.

**Acceptance Scenarios**:

1. **Given** a page with a question, **When** any visitor (signed in or not) opens it, **Then** the question and its options appear in the teacher's order.
2. **Given** an unanswered question, **When** the visitor clicks a wrong option, **Then** that option is marked wrong with an "Incorrecto" message, and the remaining options stay clickable.
3. **Given** an unanswered question, **When** the visitor clicks the right option, **Then** it is marked right with a "Correcto" message and all options lock.
4. **Given** a wrong answer is showing, **When** the visitor clicks another option, **Then** the previous wrong marking clears and the new result shows.
5. **Given** the page's data as delivered to a visitor (including inside groups), **Then** it does not contain which option is correct.
6. **Given** the check cannot reach the server, **When** the visitor clicks, **Then** a short "could not check, try again" message shows, the question stays unanswered and nothing breaks.
7. **Given** several questions on one page, **Then** each keeps its own state independently.
8. **Given** a narrow screen, **Then** the options fit without horizontal scrolling (a row of 1–3 blocks, or inside a group).
9. **Given** the question is used with a keyboard or screen reader, **Then** options are focusable buttons, and the result is announced.
10. **Given** a page with no question blocks, **Then** it looks and behaves exactly as before.

---

### Edge Cases

- Question and option text is plain text, shown exactly as typed; markup is never interpreted.
- The teacher edits a question while a visitor has the page open: the visitor's next click is checked against the *new* content (a stale click may be marked wrong or refused); a reload shows the current version. No special handling.
- If the teacher removes or changes the type of the block while a visitor has the page open, the check returns "not found" and the visitor sees the same generic "could not check" message.
- Because there are only 2–4 options, anyone can find the answer by clicking through them. Accepted for ungraded practice; the goal is to keep the answer out of the page data, not to stop determined guessing. No rate limiting in this feature.
- A wrong answer never reveals which option was correct.
- Deleting a page or lesson removes its question blocks (same cascade as other blocks).
- A question inside a group works exactly as at top level.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a choice question block in the page builder as part of the same ordered, row-arranged content as other blocks, at top level or inside a group.
- **FR-002**: A choice question MUST have a question text (plain text, 1–300 characters) and 2–4 options (each plain text, 1–100 characters, distinct ignoring case), exactly one of which is marked correct.
- **FR-003**: The editor MUST show a live preview that can be clicked and shows right/wrong locally.
- **FR-004**: The teacher MUST be able to reorder, arrange, edit and remove question blocks like any other block, with removal requiring confirmation. Question blocks count toward the existing page block limit.
- **FR-005**: Invalid content MUST be refused with a clear message and leave existing data unchanged.
- **FR-006**: Visitors MUST see the question and options on the public lesson page and be able to answer; each click MUST be checked by the server.
- **FR-007**: The correct option MUST NOT appear in any response delivered to non-teachers, including the public lesson response, group children, and check responses for wrong answers. The teacher's admin responses MUST include it.
- **FR-008**: Checking MUST be available to everyone who can view the page (signed in or not) and MUST NOT store anything: no attempts, no results, no progress.
- **FR-009**: After a right answer the options MUST lock; after a wrong answer the visitor MUST be able to try again, without limit.
- **FR-010**: A failed check (network, server, removed block) MUST leave the question unanswered and show a retry message.
- **FR-011**: Only the teacher MUST be able to create, edit, arrange or delete question blocks.
- **FR-012**: Pages without question blocks MUST look and behave exactly as before.
- **FR-013**: The question MUST be usable by keyboard, fit phones and desktops without horizontal scrolling, and announce its result to assistive technology.

### Key Entities

- **Choice question block**: a content block on a lesson page alongside the other types. Attributes: question text, 2–4 ordered options, which option is correct, position/row. Belongs to one page (or one group) and is removed with it. It stores no visitor data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a 3-option question next to a text and a photo, and save it, in under 2 minutes.
- **SC-002**: In 100% of public lesson responses, no question block reveals its correct option.
- **SC-003**: A visitor sees a right/wrong result within one second of clicking an option on a normal connection.
- **SC-004**: Existing pages with text, image, button, text-input and group blocks are unchanged, with zero regressions.
- **SC-005**: Reloading a page always returns every question to its unanswered state.
