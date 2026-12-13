# Feature Specification: Find the Errors Activity Block

**Feature Branch**: `089-find-errors-activity`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Create activity of type: "Find the errors" where the student will have to click on something, either a button or a textbox, but it must be an external block, like all the other activies curently work"

## Background

Lesson pages built with the page builder already offer several activities (question with answer buttons or pictures, fill-in-the-answer, multi-blank, drag-and-drop with blocks, matching, sort, classify). Homework already has a "spot the wrong words" question, but lesson pages have no way to ask the learner to **find what is wrong**. This feature adds a **Find the errors** activity for lesson pages. Like every other lesson activity it owns no content of its own: it **links existing blocks of the page** — the teacher builds the sentence or text out of ordinary blocks placed anywhere in the layout (e.g. one button per word in a row: "Yo / tiene / veinte / años"), links them to the activity and marks which of them are wrong. Learners click the blocks they think are wrong and check.

## Clarifications

### Session 2026-12-13

- Q: Which blocks can be linked as items? → A: Buttons, formatted-text blocks and image blocks (types may be mixed); typing boxes (cuadro de texto) are not eligible.
- Q: Do learners see how many errors there are? → A: Yes — the count is shown, marks are capped at it, and Comprobar needs exactly that many marks.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher builds a find-the-errors activity (Priority: P1)

The teacher places the pieces as ordinary blocks of the page wherever she wants them (e.g. one button per word side by side in a row, one text block per sentence one under another, or a set of pictures). She adds a find-the-errors activity, links those blocks as its items (in the activity editor, from the page's blocks that are not yet linked to any activity) and marks each linked item as **wrong** or **correct**. For each wrong item she may type an optional correction ("tengo"), shown to learners once the activity is solved or revealed. She may add an instruction ("Encuentra los 2 errores") and an explanation shown after a correct answer.

**Why this priority**: Without authoring there is nothing for learners to do.

**Independent Test**: Put 6 word buttons in a row on a page, add a find-the-errors activity, link all 6, mark 2 as wrong with a correction on one of them, save, reload the builder and verify links, wrong marks, corrections, instruction and explanation persisted.

**Acceptance Scenarios**:

1. **Given** the page builder of a regular lesson page, **When** the teacher chooses **add find-the-errors activity**, **Then** an empty draft activity is created at the top level of the page and its editor opens.
2. **Given** button, formatted-text and image blocks of the page not linked to any activity (top level or inside a group), **When** the teacher links them, **Then** each linked block shows a badge naming its activity (and whether it is marked wrong); a block already linked to another activity of any kind cannot be picked.
3. **Given** linked items, **When** the teacher marks some as wrong and gives some of them a correction, **Then** the marks and corrections are saved with the activity; unmarked items are correct (distractors).
4. **Given** an activity with fewer than 2 linked items, no wrong item, or no correct item, **When** the teacher looks at its card, **Then** it says what is missing and the activity is not shown to learners.
5. **Given** a linked block is deleted (or the group holding it), **When** the builder reloads, **Then** it disappears from the activity (with its wrong mark and correction); deleting the activity never deletes the linked blocks; moving blocks around the page never changes the links.
6. **Given** a theory lesson page or a group, **Then** the activity cannot be added there.

---

### User Story 2 - Learner finds the errors and checks (Priority: P1)

A learner (signed in or not) opens the lesson page. The linked blocks are where the teacher put them, looking like selectable items, and the activity says how many errors there are to find. The learner clicks (or taps / presses Enter or Space on) the blocks they think are wrong to mark them; clicking a marked block unmarks it. They cannot mark more blocks than there are errors. Pressing **Comprobar** tells them whether they found all the errors; each block they marked is shown as right (it is an error) or wrong (it was correct). They can change their marks and retry as many times as they like. A fully correct check locks the activity and shows the corrections next to the wrong blocks and the explanation (if any). After 3 wrong checks a **Mostrar respuesta** button marks every error and shows the corrections and explanation.

**Why this priority**: This is the value delivered to students.

**Independent Test**: Open the public lesson, mark one error and one correct block, check, see which mark is wrong, fix the marks, check again, then reload and confirm the activity starts empty.

**Acceptance Scenarios**:

1. **Given** a playable activity, **When** the page opens, **Then** its linked blocks are in the teacher's places, nothing is marked, and the activity shows the number of errors to find; nothing hints at which blocks are wrong.
2. **Given** an unmarked linked block, **When** the learner activates it (mouse, touch, Enter or Space), **Then** it becomes visibly marked; activating it again unmarks it; screen readers announce the marked state.
3. **Given** the learner has already marked as many blocks as there are errors, **When** they activate another unmarked block, **Then** it is not marked and they are told to unmark one first.
4. **Given** fewer marks than errors, **Then** **Comprobar** stays disabled.
5. **Given** marks that are not all errors, **When** the learner checks, **Then** they are told it is not correct, each marked block is shown right or wrong, and blocks they did not mark are not revealed; they can keep changing marks.
6. **Given** marks on exactly the errors, **When** the learner checks, **Then** positive feedback, the corrections next to the wrong blocks and the explanation (if any) appear, and the activity locks.
7. **Given** three wrong checks during the current visit, **Then** **Mostrar respuesta** appears; using it unmarks any correct block the learner had marked, marks every error, shows the corrections and the explanation (if any) and locks the activity.
8. **Given** public lesson data inspected by a non-teacher, **Then** neither which blocks are wrong, the corrections nor the explanation can be read from it until a correct check or a reveal.
9. **Given** a reload or a new visit, **Then** the activity starts unmarked again; nothing is stored.

---

### User Story 3 - The activity counts toward page completion (Priority: P2)

For a signed-in learner, a page with a find-the-errors activity behaves like pages with the other check-step activities: the bottom button first reads **Comprobar** and checks this activity together with the page's other ones, and **Continuar** is enabled only when it is solved or revealed.

**Why this priority**: Keeps course progress consistent with the other activities; the activity is usable without it.

**Independent Test**: Signed in, open a page with the activity and verify Continuar stays disabled until it is solved or revealed.

**Acceptance Scenarios**:

1. **Given** a signed-in learner on a page with an unfinished find-the-errors activity, **Then** **Continuar** is disabled with the usual reason.
2. **Given** the bottom **Comprobar** for signed-in learners, **When** pressed, **Then** this activity is checked together with the page's other check-step activities, and its own Comprobar is hidden, as for the other activities.
3. **Given** a signed-out visitor, the teacher preview or the builder, **Then** the activity keeps its own **Comprobar** button.

---

### User Story 4 - Teacher tries the activity before publishing (Priority: P3)

The activity card in the builder lists the linked items with their wrong/correct marks and corrections and what is missing, plus a try-it preview; Vista previa shows the page exactly as learners will.

**Independent Test**: Try a wrong and a right set of marks in the builder's try-it preview and in Vista previa.

**Acceptance Scenarios**:

1. **Given** a configured activity, **When** the teacher tries it in the builder or Vista previa, **Then** feedback matches what learners see.
2. **Given** an unpublished change to the activity, **Then** learners keep seeing the published version until the page is published.

---

### Edge Cases

- Two linked buttons with the same label where only one is marked wrong (e.g. "es" used correctly once and wrongly once): blocks are judged individually by identity, not by content — marking the correct copy is wrong.
- A learner reaches the mark limit: further unmarked blocks cannot be marked until one is unmarked; marked blocks can always be unmarked until the activity locks.
- A linked block of another type (e.g. a typing box), of another page, or already linked to another activity of any kind → refused when saving.
- More than 20 linked items → refused with the existing "activity full" error.
- A correction longer than 100 characters, or a correction on an item not marked wrong → refused when saving (unmarking an item drops its correction in the editor).
- A non-playable activity (fewer than 2 existing items, no wrong item, or no correct item left after deletions) is left out for learners and its blocks stay ordinary blocks.
- Two linked image blocks showing the same picture, only one marked wrong: judged individually, like duplicate labels.
- A linked image block with empty alt text is announced with a generic name ("Imagen N"); a broken picture stays a clickable placeholder.
- A linked block that is a formatted-text block keeps its formatting; links inside it do not navigate while it is a selectable item.
- A linked button that carries an audio clip keeps playing it when activated, like matching items.
- On slide pages and inside groups, linked blocks behave the same; on phones, rows stack as usual.
- The page is already at its block limit → creation refused with the existing error.
- The activity is removed from the published page while a learner has it open → checking tells them the activity has changed, as for other activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The builder MUST offer **add find-the-errors activity** at the top level of regular lesson pages only (not inside groups, not on theory lessons), creating an empty draft and opening its editor.
- **FR-002**: A find-the-errors activity MUST store an optional instruction (≤ 300 characters), an optional explanation (≤ 300 characters) and 0–20 linked items in the teacher's order, each with a wrong/correct mark and, for wrong items only, an optional correction (≤ 100 characters). Each item is a distinct existing **button, formatted-text or image block** of the same page (top level or inside a group); typing boxes are not eligible. One activity may mix these types. It owns no item content and no layout of its own.
- **FR-003**: Saving MUST refuse (422) ids that are not button, formatted-text or image blocks of the same page or that are already linked to another activity of any kind; more than 20 items → the existing "activity full" error (409). Links, marks and corrections are edited with the existing block update, like the other activities.
- **FR-004**: Deleting a linked block (or its group) MUST remove it from the activity together with its mark and correction; deleting the activity MUST NOT delete the linked blocks; moving or rearranging blocks MUST NOT change the links.
- **FR-005**: An activity is **playable** only with at least 2 existing linked items, at least 1 of them wrong and at least 1 correct; non-playable activities MUST be left out of the public lesson (their blocks stay ordinary blocks) and cannot be checked or revealed.
- **FR-006**: Learners MUST see the linked blocks of a playable activity in place as selectable items, plus the number of errors to find; they MUST be able to mark/unmark blocks by mouse, touch and keyboard, with the marked state announced to assistive technology, and MUST NOT be able to mark more blocks than there are errors.
- **FR-007**: The public lesson data MUST NOT reveal which blocks are wrong, the corrections or the explanation to non-teachers; only the instruction, the number of errors and the linked blocks themselves are public.
- **FR-008**: Checking MUST be done by the server, open to everyone, take the set of marked blocks (as many as there are errors) and return overall right/wrong plus right/wrong for each marked block — never which unmarked blocks are wrong — and, only when everything is right, the corrections and the explanation. Nothing is stored; retries are unlimited; a correct check locks the activity.
- **FR-009**: After 3 wrong checks in the current visit, the page MUST offer **Mostrar respuesta**; a server-side reveal open to everyone returns the wrong blocks, their corrections and the explanation (if any); the page clears the learner's marks, marks exactly the errors and locks. The 3-try gate is page behaviour only.
- **FR-010**: For signed-in learners the activity MUST be a required activity for **Continuar** and take part in the page-level **Comprobar**, exactly like the other check-step activities; signed-out visitors, the teacher preview and the builder keep the activity's own Comprobar.
- **FR-011**: The activity MUST follow the existing page rules: teacher-only create/edit/delete, page block limit (the activity and each linked block count separately), row arrangement at top level, exclusion from groups, draft/publish (learners see only the published version), and slide pages.
- **FR-012**: The builder MUST show a card listing the linked items with their marks and corrections and what is missing, plus a try-it preview that checks, reveals and gives feedback exactly like the public activity; Vista previa MUST show it as learners will.
- **FR-013**: All user-facing text MUST exist in every language the site supports.
- **FR-014**: Existing activities, block types, homework (including the homework "spot the wrong words" question) and pages MUST remain unchanged.

### Key Entities

- **Find-the-errors activity**: a top-level lesson page block with an instruction, an explanation and an ordered list of linked items.
- **Item**: an existing button, formatted-text or image block of the same page linked to exactly one activity, marked wrong or correct; a wrong item may carry a correction.
- **Learner's marks**: the set of linked blocks the learner selected as wrong, at most as many as there are errors; kept only in the open page.
- **Check result**: overall right/wrong, right/wrong per marked block; corrections and explanation only when everything is right.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can link 8 existing word blocks and mark 2 of them as errors in under 2 minutes.
- **SC-002**: A learner can mark the errors among 8 blocks and check in under 20 seconds, by mouse, touch or keyboard alone.
- **SC-003**: In 100% of public lesson views, which blocks are wrong, the corrections and the explanation are absent until a correct check or a reveal.
- **SC-004**: For a test set of mark combinations (including duplicate labels and items spread across rows and groups), check results are correct in 100% of cases.
- **SC-005**: Existing pages, activities and homework look and behave exactly as before.

## Assumptions

- The learner only **identifies** errors by clicking; typing the corrected form is out of scope (the teacher's correction is shown afterwards).
- Items are judged by block identity, not by content, because the same word can be right in one place and wrong in another.
- Feedback after a wrong check covers only the blocks the learner marked; missed errors are revealed only by a correct check or Mostrar respuesta.
- Learners are anyone, signed in or not; nothing about their attempts is stored; signed-in progress is recorded only through the existing **Continuar**.
- Limits: 20 items (a short text split into word blocks needs more than the 10 of other activities, and the page limit of 100 blocks still applies), 300 characters for instruction/explanation, 100 for a correction.
