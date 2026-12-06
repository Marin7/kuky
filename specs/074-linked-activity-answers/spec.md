# Feature Specification: Linked Activity Answers

**Feature Branch**: `074-linked-activity-answers`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Linked activity answers: let a page activity use existing button blocks as its answers instead of owning its own buttons."

## Background

Today a page activity (spec 069) is a container: its answer buttons are created *inside* it, so they cannot exist before the activity, cannot be placed freely on the page, and cannot sit in rows beside other content or inside groups. The teacher wants to build the page first (create ordinary buttons anywhere) and then create an activity that *uses* those existing buttons as its answers.

## Clarifications

### Session 2026-12-06

- Q: Where do visitors see right/wrong feedback and the explanation when answer buttons are scattered? → A: In the activity block under its prompt; the clicked button also shows its own right/wrong state where it sits.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Turn existing buttons into an activity's answers (Priority: P1)

A teacher has already built a page with several ordinary buttons (laid out in rows, beside text or images, or inside a group). She adds an activity, picks 2–4 of those buttons as its answers, and marks one as correct. The buttons stay exactly where she placed them.

**Why this priority**: This is the whole point of the feature; without it nothing else has value.

**Independent Test**: In the builder, create three buttons (one inside a group), add an activity, link the three buttons, mark one correct; open the public lesson and answer the activity from the buttons' original positions.

**Acceptance Scenarios**:

1. **Given** a page with three unlinked buttons, **When** the teacher adds an activity and links them, **Then** the activity shows the three labels as its answers and the buttons keep their position in the page layout.
2. **Given** an activity with a button already linked to *another* activity, **When** the teacher opens the picker, **Then** that button is not offered; unlinked buttons are.
3. **Given** an activity with 4 linked answers, **When** the teacher tries to link a fifth, **Then** it is refused with the existing "activity full" error.
4. **Given** a linked activity, **When** the teacher marks one linked button as correct, **Then** exactly one answer is correct; the correct answer must be one of the linked buttons.
5. **Given** the teacher rearranges linked buttons (rows, groups, up/down, drag and drop), **When** the layout saves, **Then** the links and the correct answer are unchanged.

---

### User Story 2 - Visitor answers using buttons placed anywhere (Priority: P1)

A visitor sees the activity's prompt (if any) and the linked buttons where the teacher put them, wherever that is (beside text, in a group, in a row). Clicking a button checks it with the server: a right answer shows positive feedback (plus the explanation when present) and locks the answers; a wrong answer shows negative feedback and allows retries. Nothing is stored; a reload resets it.

**Why this priority**: The visitor-facing behaviour must keep working exactly as before while the buttons move out of the container.

**Independent Test**: Open the public lesson; click a wrong then the right linked button, including one inside a group; verify feedback, locking, and that a reload resets.

**Acceptance Scenarios**:

1. **Given** a playable activity with linked buttons in different places, **When** the visitor clicks a wrong button, **Then** negative feedback shows in the activity block, the clicked button shows its wrong state, and the visitor may retry.
2. **Given** the same activity, **When** the visitor clicks the correct button, **Then** positive feedback (and explanation if non-empty) shows in the activity block and all linked buttons lock.
3. **Given** a button that is not linked to any activity, **When** the visitor clicks it, **Then** nothing happens (inert, as today).
4. **Given** the public lesson data, **When** inspected by a non-teacher, **Then** it never reveals which linked button is correct or the explanation, only what is needed to tie each linked button to its activity.
5. **Given** an activity that is not playable (fewer than 2 linked answers or no correct answer), **When** a visitor opens the lesson, **Then** the activity is left out and its linked buttons are shown as ordinary inert buttons.

---

### User Story 3 - Keep links consistent when blocks are deleted or moved (Priority: P2)

Deleting a linked button unlinks it (resetting the correct answer if it was the correct one). Deleting the activity unlinks its buttons but never deletes them. The builder clearly marks linked buttons and tells which activity they belong to, and the activity card shows what is still missing.

**Why this priority**: Prevents dangling references and makes the relationship understandable, but the core flow works without it being polished.

**Independent Test**: Link three buttons, mark one correct; delete the correct button and verify it disappears from the activity and the correct answer resets; delete the activity and verify the remaining buttons survive as ordinary buttons.

**Acceptance Scenarios**:

1. **Given** a linked correct button, **When** it is deleted, **Then** it leaves the activity's answers and the correct answer becomes "none".
2. **Given** an activity with linked buttons, **When** the activity is deleted, **Then** all its buttons remain on the page as ordinary buttons.
3. **Given** a linked button, **When** the teacher views it in the builder, **Then** it shows a badge "Respuesta de una actividad" and names its activity.
4. **Given** an activity with fewer than 2 answers or no correct answer, **When** shown in the builder, **Then** the card lists what is missing and offers a try-it preview when playable.
5. **Given** a linked activity, **When** the teacher reorders its answers with up/down in the editor, **Then** the answer order changes independently of page layout.

---

### User Story 4 - Existing activities keep working (Priority: P1)

Pages already authored with the old container activities continue to work after the upgrade: each former child button becomes an ordinary button placed right after its activity and linked as an answer, with order and correct answer preserved.

**Why this priority**: Live content must not break.

**Independent Test**: Take a database with container activities, apply the upgrade, and verify each activity has the same answers, same order, same correct answer, and the public lesson behaves identically.

**Acceptance Scenarios**:

1. **Given** an old activity with 3 child buttons and the second correct, **When** the upgrade runs, **Then** three top-level buttons follow the activity, each its own row, in the same order, linked, with the second correct.
2. **Given** a page that would exceed the 100-block limit after conversion, **When** the upgrade runs, **Then** conversion still completes with no content lost; the page simply cannot gain more blocks until it is back under the limit.

### Edge Cases

- A button linked to an activity is moved into or out of a group: link unchanged.
- A button is linked to an activity on a different page: refused.
- A button already linked elsewhere, a non-button block, or a nonexistent block is submitted as an answer: refused.
- Same button listed twice in one activity: refused.
- Correct answer set to a button that is not linked: refused.
- Unlinking the correct button: correct answer resets to none.
- Visitor submits a check for a button that is not one of the activity's answers: refused (422); unknown or non-playable activity: not found (404).
- Activities cannot be placed in or hold groups; theory lessons are unaffected.
- Page already at 100 blocks: no new block (activity or button) can be added; linking uses existing blocks and is unaffected.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: An activity MUST NOT contain blocks; it is created top level only and holds its prompt (optional), explanation (optional), an ordered list of linked answer buttons, and the correct answer.
- **FR-002**: Only button blocks of the same lesson page, either top level or inside a group, MUST be linkable as answers.
- **FR-003**: A button MUST belong to at most one activity; linking a button already linked elsewhere MUST be refused.
- **FR-004**: An activity MUST allow at most 4 linked answers; exceeding it MUST be refused with the existing "activity full" error.
- **FR-005**: The correct answer MUST be one of the activity's linked buttons or none; anything else MUST be refused.
- **FR-006**: The teacher MUST be able to link and unlink buttons, mark the correct answer, and reorder answers with up/down in the activity editor; answer order is independent of page layout.
- **FR-007**: Deleting a linked button MUST unlink it, and reset the correct answer if it was the correct one. Deleting an activity MUST unlink its buttons and never delete them.
- **FR-008**: Moving or rearranging buttons (rows, groups, reorder, drag and drop) MUST NOT change any link or the correct answer.
- **FR-009**: The builder MUST mark linked buttons with a "Respuesta de una actividad" badge naming their activity, offer only unlinked buttons in the picker, and show on the activity card what is missing (fewer than 2 answers, no correct answer) plus a try-it preview when playable.
- **FR-010**: Existing button editing (label, colour, size) MUST be unchanged and apply to linked buttons.
- **FR-011**: For visitors, linked buttons MUST act as the activity's answers where they are placed, with unchanged behaviour except where messages appear: server-side check, positive feedback plus explanation on a right answer and locking, negative feedback and retries on a wrong one, nothing stored, reload resets. Feedback and explanation MUST appear in the activity block under its prompt (also when the prompt is empty); each clicked button also shows its own right/wrong state in place.
- **FR-012**: Buttons not linked to any activity MUST stay inert.
- **FR-013**: The correct answer and explanation MUST never reach non-teachers before a right answer; public data MUST carry for each linked button only what ties it to its activity, and MUST NOT reveal which one is correct.
- **FR-014**: An activity with fewer than 2 linked answers or no correct answer MUST be left out of the public lesson; its linked buttons MUST render as ordinary inert buttons, and checking it MUST return not found.
- **FR-015**: Checking an answer MUST keep its contract: a button that is not one of the activity's answers is refused (validation error); an unknown, non-activity or non-playable activity is not found.
- **FR-016**: The 100-block page limit MUST count the activity and every button as independent blocks.
- **FR-017**: Page layout validation MUST no longer treat an activity as a container; activities MUST stay out of groups.
- **FR-018**: An upgrade MUST convert every existing container activity: each child button becomes a top-level button placed right after the activity, one per row, in the original order, linked as an answer with the correct answer preserved; no content is lost.
- **FR-019**: If conversion leaves a page above 100 blocks, the conversion MUST still complete and the page MUST only refuse further additions until it is back within the limit.
- **FR-020**: Theory lessons MUST be unaffected.

### Key Entities

- **Activity**: a top-level page block with a prompt, optional explanation, an ordered list of linked answer buttons (0–4) and a correct answer chosen among them.
- **Answer button**: an ordinary button block that may be linked to at most one activity of its page; its position in the layout is independent of the link.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can turn 3 existing buttons into a working activity in under 1 minute without recreating any button.
- **SC-002**: 100% of existing activities behave identically for visitors (same answers, order, correct answer, feedback) after the upgrade.
- **SC-003**: Visitors can answer an activity from buttons placed beside other content or inside a group, with feedback appearing immediately after each click.
- **SC-004**: In all tested cases, public lesson data exposes the correct answer to non-teachers 0 times.
- **SC-005**: Rearranging or moving linked buttons changes a link or the correct answer in 0 cases; deleting an activity deletes 0 buttons.
- **SC-006**: Every refused link attempt (other page, already linked, non-button, fifth answer, duplicate, invalid correct answer) gives the teacher a clear error and leaves the activity unchanged.

## Assumptions

- Linked buttons of a non-playable activity are shown as ordinary inert buttons (not hidden), so no authored content disappears.
- Pages pushed over 100 blocks by the upgrade are tolerated until the teacher removes blocks; nothing is deleted automatically.
- The teacher alone manages links; visitors never see link management.
- Linking fill-in-the-answer to text inputs, true/false and drag-and-drop activities, storing attempts or progress, new activity types and draft/preview are out of scope.
