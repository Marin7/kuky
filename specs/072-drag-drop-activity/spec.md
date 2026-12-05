# Feature Specification: Drag-and-Drop Activity

**Feature Branch**: `072-drag-drop-activity`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Map the activity to drag and drop to the new page builder for Lesson pages"

## Clarifications

### Session 2026-12-05

- Q: What is "the drag-and-drop activity"? → A: The drag-and-drop question type teachers already use in homework (a sentence with blanks and a bank of word chips the student drags into the blanks), brought into the lesson page builder as another kind of activity next to click-the-answer, fill-in-the-answer and true/false.
- Q: Does it follow the same rules as the other page activities? → A (default): yes — ungraded practice, nothing stored, unlimited retries, the correct words and explanation never reach visitors before a right answer, public server-side check, teacher-only authoring, top level only (never inside a group), counts toward the page's block limit.
- Q: How are blanks and the word bank limited? → A (default): same limits as homework drag-and-drop — 1–10 blanks, a bank of 1–30 chips (it may be smaller than the number of blanks when a chip is reused, or larger with distractors), 1–10 accepted chips per blank; the same chip may be accepted by several blanks (then it can be reused).
- Q: How does a wrong attempt respond? → A (default): "Incorrecto" only; it does not say which blanks are wrong, so the answer cannot be learned by elimination before it is solved.
- Q: What happens when Comprobar is pressed with empty blanks? → A: Comprobar is disabled until every blank holds a chip, so an incomplete answer can never be submitted and "Incorrecto" always means a real wrong attempt.
- Q: In what order do visitors see the word bank? → A: Shuffled each time the page loads, then kept stable until the next reload, so the teacher's chip order never gives the answer away and chips don't jump while dragging.
- Q: Which language do the buttons and result messages use? → A: The visitor's chosen site language, as for the other activities; the teacher does not pick it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a drag-and-drop activity to a lesson page (Priority: P1)

In the page builder the teacher adds a **drag-and-drop activity** to a lesson page, in the same ordered, row-arranged content as other blocks (top level only). She writes a sentence or short text with blanks (for example "Yo ___ estudiante y ella ___ profesora"), builds the bank of word chips, marks which chip(s) are correct for each blank, and may add an optional explanation shown after a right answer. She can try it in the builder, and edit, arrange or delete it like any other block.

**Why this priority**: Without authoring there is nothing for visitors to solve.

**Independent Test**: Add an activity with the text "Yo ___ estudiante y ella ___ profesora", bank chips "soy", "es", "eres", correct "soy" for blank 1 and "es" for blank 2, plus an explanation; reload (all persisted); in the builder preview drop the right and wrong chips and see the result.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** she adds a drag-and-drop activity, **Then** it appears as its own row at the end with placeholder text, no blanks or chips yet, and a notice that visitors cannot see it until it has at least one blank and every blank has a correct chip.
2. **Given** an activity, **When** she edits the text (1–500 characters, 1–10 blanks), the chips (1–30, each 1–40 characters), which chips are correct per blank (1–10 each), or the explanation (0–300), **Then** the changes persist after reload; invalid content is refused with a clear message and nothing changes.
3. **Given** a complete activity, **Then** the builder says it is visible to visitors and offers a "Probar la actividad" preview that checks locally, with no server call.
4. **Given** a chip that is correct for no blank, **Then** it is allowed (a distractor); a chip correct for several blanks makes the bank reusable for those blanks.
5. **Given** an activity, **When** she moves it (up, down, beside other blocks) or deletes it after confirming, **Then** it behaves like any other block; it can never be placed inside a group or another activity.
6. **Given** a page at the block limit, **When** she adds the activity, **Then** it is refused with the usual limit message.
7. **Given** a non-teacher user, **When** they try to create, edit, arrange or delete it, **Then** the action is refused.

---

### User Story 2 - Visitors drag words into blanks and get checked (Priority: P1)

A visitor sees the text with empty blanks and a bank of word chips. They drag chips into blanks (or, without dragging, pick a chip then pick a blank), can swap or remove a placed chip, and press **Comprobar**. The server checks it and the page shows **¡Correcto!** when every blank holds an accepted chip, else **Incorrecto**. After a wrong attempt the visitor can rearrange and check again, without limit. After a right answer the blanks lock and the explanation (if any) appears. Nothing is stored; a reload resets the activity. An incomplete activity is not shown to visitors. Pages without drag-and-drop activities look exactly as before.

**Why this priority**: This is the learner-facing value.

**Independent Test**: Signed out, open the page, fill the blanks wrongly and check (Incorrecto, still editable), fix them and check (Correcto, locked, explanation shown), reload (reset). Inspect the page's data and confirm neither the correct chips nor the explanation is in it.

**Acceptance Scenarios**:

1. **Given** a complete activity, **When** any visitor (signed in or not) opens the page, **Then** the text with empty blanks and the whole chip bank appear, the chips in a shuffled order that stays fixed until the page is reloaded (never the teacher's authored order).
2. **Given** a chip and an empty blank, **When** the visitor drags the chip onto the blank (mouse or touch), **Then** it sits in the blank; dropping on a filled blank swaps it; a placed chip can be removed or moved back to the bank.
3. **Given** a bank where no chip is accepted by more than one blank, **Then** a placed chip is unavailable in the bank until removed; **given** a reusable bank, **Then** the chip stays available and can fill several blanks.
4. **Given** the visitor uses a keyboard or screen reader, **When** they select a chip and then a blank, **Then** the chip is placed — every action available by dragging is available without dragging.
5. **Given** one or more blanks are empty, **Then** Comprobar is disabled (and says why to assistive technology); **when** every blank holds a chip, **Then** it becomes enabled.
6. **Given** a wrong answer, **When** checked, **Then** "Incorrecto" shows, nothing about which blank is wrong, the right chips or the explanation is revealed, and the visitor can keep rearranging and re-check.
7. **Given** a right answer, **When** checked, **Then** "Correcto" shows, the blanks lock, and the explanation (if any) appears.
8. **Given** the page's data as delivered to a visitor, **Then** it contains the text, blank count and chip labels but neither which chips are correct nor the explanation.
9. **Given** an incomplete activity, **Then** visitors do not see it and cannot check answers for it.
10. **Given** the check cannot reach the server, **Then** a short "could not check, try again" message shows and the placed chips stay as they were.
11. **Given** several activities (of any kind) on one page, **Then** each keeps its own state independently.
12. **Given** a narrow screen, **Then** the text, blanks and bank fit without horizontal scrolling and dragging works by touch.
13. **Given** a page with no drag-and-drop activities, **Then** it looks and behaves exactly as before, including existing activities.

---

### Edge Cases

- Text, chip labels and explanation are plain text shown exactly as typed.
- The builder and its local preview show chips in the authored order (the teacher needs to edit them); only the public page shuffles.
- Two chips with the same label are distinct chips; correctness is per chip, not per label.
- Deleting a chip removes it from every blank's correct set; a blank left with no correct chip makes the activity a draft.
- Removing a blank from the text (or adding one) updates the blank list; correct-chip choices of unaffected blanks are kept.
- An activity with no blank, or with a blank lacking a correct chip, is a draft: not delivered, not checkable.
- The teacher edits the activity while a visitor has the page open: the next check uses the new content (a stale chip id counts as wrong).
- Removing a chip from a blank disables Comprobar again until it is refilled.
- Failed checks do not change the activity's state or the placed chips.
- Existing homework and quiz drag-and-drop questions and their grading are unaffected.
- Deleting a page or lesson removes its drag-and-drop activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a drag-and-drop activity in the page builder as part of the same ordered, row-arranged content as other blocks, at top level only.
- **FR-002**: The activity MUST have text with 1–10 blanks (1–500 characters), a bank of 1–30 word chips (each 1–40 characters), for each blank 1–10 accepted chips, and an optional explanation (plain text, 0–300).
- **FR-003**: An activity MUST be visible and answerable by visitors only when it has at least one blank and every blank has at least one accepted chip; otherwise it is neither delivered to visitors nor checkable.
- **FR-004**: The builder MUST show what is missing before visitors can see an activity and offer a local preview.
- **FR-005**: The teacher MUST be able to reorder, arrange, edit and remove the activity like any other block, removal requiring confirmation; it counts toward the page's block limit.
- **FR-006**: Invalid content MUST be refused with a clear message and leave existing data unchanged.
- **FR-007**: Visitors MUST be able to place chips into blanks by dragging, and by selecting a chip then a blank; to swap, move and remove placed chips; and to submit the arrangement for checking once every blank is filled.
- **FR-008**: A chip accepted by more than one blank MUST stay available after being placed; otherwise a placed chip MUST be unavailable in the bank until removed.
- **FR-009**: The accepted chips per blank and the explanation MUST NOT appear in the public lesson response; a wrong result MUST NOT reveal either nor which blanks are wrong; a right result returns the explanation only when one exists.
- **FR-010**: Checking MUST be available to everyone who can view the page (signed in or not), MUST be done by the server, and MUST NOT store anything.
- **FR-011**: A check is right only when every blank holds one of its accepted chips; after a right answer the blanks MUST lock and the explanation (if any) appear; after a wrong answer the visitor MUST be able to rearrange and re-check without limit; a failed check MUST leave the activity as it was.
- **FR-012**: Only the teacher MUST be able to create, edit, arrange or delete drag-and-drop activities.
- **FR-013**: Existing pages, existing block types and homework/quiz drag-and-drop questions MUST be unchanged.
- **FR-014**: The activity MUST be usable by keyboard and touch, fit phones and desktops without horizontal scrolling, and announce placements and the result to assistive technology.
- **FR-015**: Button labels and right/wrong messages MUST appear in the visitor's chosen site language, consistent with the other page activities; the teacher cannot override it.

### Key Entities

- **Drag-and-drop activity**: a top-level block of a lesson page. Attributes: text with blanks, word bank (chips with identity and label), per-blank accepted chips, optional explanation, position/row.
- **Word chip**: one item of the bank; may be accepted by zero, one or several blanks.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build a complete activity with three blanks and five chips, and see it saved, in under 3 minutes.
- **SC-002**: In 100% of public lesson responses, no drag-and-drop activity reveals its accepted chips or explanation, and no wrong result ever does.
- **SC-003**: A visitor sees a right/wrong result within one second of pressing Comprobar on a normal connection.
- **SC-004**: An incomplete activity is never shown to visitors.
- **SC-005**: A visitor can complete an activity using only a keyboard, and using only touch on a phone, with no loss of capability compared with a mouse.
- **SC-006**: Existing pages are unchanged, with zero regressions; reloading always returns every activity to its unanswered state.

## Assumptions

- Teacher-authored ungraded practice only: no attempts, scores or progress are stored, same as the other page activities.
- Blanks are marked in the text with `___` (three underscores), exactly as homework drag-and-drop does, so teachers reuse the same habit.
- One text per activity; a teacher who wants several sentences adds several activities or uses one text with several blanks.
- Matching is by chip identity, not by label text.
- There is no "reveal answer" action (not requested; the other activities with a reveal are free-text ones).
- The existing page-block limit, row arrangement, teacher-only management and public read rules apply unchanged.

## Addendum: pictures layout

A teacher can instead build the activity from 1–10 library pictures: each picture gets a drop box under it, there is no text with blanks (the text is only an optional instruction), and the visitor drags a word into the box of each picture. Everything else (bank, accepted chips per picture, check on **Comprobar**, explanation, nothing stored) is unchanged. A picture used by an activity cannot be deleted from the library.
