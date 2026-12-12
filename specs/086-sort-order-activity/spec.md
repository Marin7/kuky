# Feature Specification: Sort Activity Block

**Feature Branch**: `086-sort-order-activity`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Create activity type of "Sort" where students have to arrange certain words or pictures in the correct order."

## Background

Lesson pages built with the page builder already offer several activities: a question with answer buttons, fill-in-the-answer, multi-blank, drag-and-drop with blocks and matching. None of them asks the learner to put things **in order** — e.g. arrange scrambled words into a correct Spanish sentence ("Yo / me / llamo / Ana"), or arrange pictures into the steps of a story or daily routine. This feature adds a dedicated **Sort** activity. Like the other lesson activities it **links existing blocks of the page** (buttons, text blocks, image blocks) as its items, and the blocks **stay where the teacher placed them**: the places those blocks occupy on the page become the positions of the sequence. Learners see the blocks shuffled among those places and swap them until each place holds the right block, then check.

## Clarifications

### Session 2026-12-12

- Q: Where do the Sort activity's items come from? → A: Like the other activities, it links existing button, text and image blocks of the page; the blocks stay where they are on the page and are reordered in place.
- Q: How are the items laid out for learners? → A: By the page layout itself — the blocks stay where the teacher placed them, so the activity has no layout setting (an earlier "row or list per activity" answer was dropped when the first answer changed to in-place reordering).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher builds a sort activity (Priority: P1)

The teacher places the pieces as ordinary blocks of the page wherever she wants them (e.g. one button per word side by side in a row, or image blocks in a group of pictures; text blocks are allowed too). She adds a sort activity, links those blocks as its items and lists them **in their correct order** in the activity editor (move up/down, unlink). The **places** the linked blocks occupy on the page, read in page order (rows top to bottom, left to right; a group's children in their own order), are the positions 1…N; the correct arrangement puts the 1st item of the list in position 1, the 2nd in position 2, and so on. She may add an instruction ("Ordena las palabras para formar una frase") and an explanation shown after a correct answer.

**Why this priority**: Without authoring there is nothing for learners to do.

**Independent Test**: Create 5 word buttons in a row and 4 image blocks in a group on a page, add two sort activities linking them, save, reload the builder and verify the links, their correct order, the instruction and the explanation persisted.

**Acceptance Scenarios**:

1. **Given** the page builder of a regular lesson page, **When** the teacher chooses **add sort activity**, **Then** an empty draft activity is created at the top level of the page and its editor opens.
2. **Given** button, text and image blocks of the page not linked to any activity (top level or inside a group), **When** the teacher links them and orders them (mixing types is allowed), **Then** the saved order is the correct order and each linked block shows a badge naming its activity and its correct position; a block already linked to another activity cannot be picked.
3. **Given** an activity with fewer than 2 linked items, **When** the teacher looks at its card, **Then** it says what is missing and the activity is not shown to learners.
4. **Given** a linked block is deleted (or the group holding it), **When** the builder reloads, **Then** it disappears from the activity; deleting the activity never deletes the linked blocks.
5. **Given** the teacher moves linked blocks around the page, **Then** the links and the correct order list are unchanged; the positions simply follow the blocks' new places.
6. **Given** a theory lesson page or a group, **Then** the sort activity cannot be added there.

---

### User Story 2 - Learner arranges the items and checks (Priority: P1)

A learner (signed in or not) opens the lesson page. The linked blocks appear in the places the teacher gave them, but shuffled among those places — never already in the correct arrangement. The learner swaps blocks — by dragging one onto another, or with the keyboard/tap alternative — and presses **Comprobar** in the activity. They see whether the whole arrangement is right and which places are wrong; they can keep swapping and retry as many times as they like. A fully correct check locks the blocks and shows the explanation (if any). After 3 wrong checks a **Mostrar respuesta** button puts every block in its right place.

**Why this priority**: This is the value delivered to students.

**Independent Test**: Open the public lesson, check a wrong arrangement, see which places are wrong, fix it, check again, then reload and confirm it starts shuffled again.

**Acceptance Scenarios**:

1. **Given** a playable sort activity, **When** the page opens, **Then** its linked blocks occupy the same places as in the teacher's layout, shuffled among them, in an arrangement different from the correct one; the rest of the page is unchanged.
2. **Given** the shuffled blocks, **When** the learner drags a linked block onto another linked block of the same activity, **Then** the two swap places immediately; dropping elsewhere changes nothing.
3. **Given** a keyboard or touch-only learner, **When** they select one linked block and then another, **Then** the two swap places; selecting the same block again cancels; screen readers announce each block's position ("Posición 2 de 5") and the swap.
4. **Given** a wrong arrangement, **When** the learner checks, **Then** they are told it is not correct, each place holding the right block is marked right and every other place is marked wrong, and they can keep swapping.
5. **Given** the correct arrangement, **When** the learner checks, **Then** positive feedback and the explanation (if any) appear and the blocks lock.
6. **Given** three wrong checks during the current visit, **Then** **Mostrar respuesta** appears; using it puts every block in its correct place, shows the explanation (if any) and locks the blocks.
7. **Given** public lesson data inspected by a non-teacher, **Then** neither the correct arrangement nor the explanation can be read from it until a correct check or a reveal.
8. **Given** a reload or a new visit, **Then** the activity starts shuffled again; nothing is stored.

---

### User Story 3 - Sort activity counts toward page completion (Priority: P2)

For a signed-in learner, a page with a sort activity behaves like pages with other activities: the bottom button first reads **Comprobar** and checks the sort together with the page's other check-step activities, and **Continuar** is enabled only when the sort is correct or revealed.

**Why this priority**: Keeps course progress consistent with the other activities; the activity is usable without it.

**Independent Test**: Signed in, open a page with a sort activity and verify Continuar stays disabled until the arrangement is correct or revealed.

**Acceptance Scenarios**:

1. **Given** a signed-in learner on a page with an unfinished sort activity, **Then** **Continuar** is disabled with the usual reason.
2. **Given** the bottom **Comprobar** for signed-in learners, **When** pressed, **Then** the sort is checked together with the page's other check-step activities, and the sort's own Comprobar is hidden, as for the other activities.
3. **Given** a signed-out visitor, the teacher preview or the builder, **Then** the sort keeps its own **Comprobar** button.

---

### User Story 4 - Teacher tries the activity before publishing (Priority: P3)

The activity card in the builder lists the linked items in correct order and what is missing, plus a try-it preview (a compact row of the linked blocks); the page preview (Vista previa) shows the page exactly as learners will, blocks shuffled in place.

**Independent Test**: Try a wrong and a right arrangement in the builder's try-it preview and in Vista previa.

**Acceptance Scenarios**:

1. **Given** a configured activity, **When** the teacher tries it in the builder or Vista previa, **Then** feedback matches what learners see.
2. **Given** an unpublished change to the activity, **Then** learners keep seeing the published version until the page is published.

---

### Edge Cases

- Two linked buttons with the same label (e.g. "la" twice), or two text blocks with the same text: they are interchangeable — an arrangement is correct if every place shows the right content, whichever copy is there.
- Two linked image blocks showing the same library picture with the same alt text are interchangeable in the same way.
- All items interchangeable (only one distinct item): the activity cannot be meaningfully shuffled and is not playable (the card says so).
- More than 10 items → refused with the existing "activity full" error.
- A linked block is not a button, text or image block of the same page, or is already linked to another activity of any kind → refused when saving.
- A non-playable activity is left out for learners and its linked blocks stay ordinary blocks in their places.
- Blocks of different types or sizes swap places: each block takes on the place (row slot or group slot) of the other and keeps its own look; a picture landing in a narrow slot is shrunk to fit like any image there.
- Linked blocks spread across the page (some in a row, some in a group, some further down): any two of them can be swapped; the positions are numbered in page reading order.
- A linked text block is moved whole (its formatting kept); links inside it do not navigate while it is a sortable item.
- A linked image block with empty alt text is announced with a generic name ("Imagen N").
- A linked button that carries an audio clip keeps playing it when activated, like matching items.
- On slide pages, swapped blocks stay within the slide like any other block; on phones, rows stack as usual and the numbering of positions does not change.
- The page is already at its block limit → creation refused with the existing error.
- The activity is removed from the published page while a learner has it open → checking tells them the activity has changed, as for other activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The builder MUST offer **add sort activity** at the top level of regular lesson pages only (not inside groups, not on theory lessons), creating an empty draft and opening its editor.
- **FR-002**: A sort activity MUST store an optional instruction (≤ 300 characters), an optional explanation (≤ 300 characters) and 0–10 linked items in their correct order; each item is a distinct existing button, text or image block of the same page (top level or inside a group; one activity may mix types). It owns no item content and no layout of its own.
- **FR-003**: Saving MUST refuse (422) ids that are not button, text or image blocks of the same page or that are already linked to another activity of any kind; more than 10 items → the existing "activity full" error (409). Links are edited with the existing block update, like the other activities.
- **FR-004**: Deleting a linked block (or its group) MUST remove it from the activity; deleting the activity MUST NOT delete the linked blocks; moving or rearranging blocks MUST NOT change the links or the correct order.
- **FR-005**: The **positions** of an activity MUST be the places its existing linked blocks occupy on the page, numbered in page reading order (rows top to bottom, left to right; a group's children in their own order). The correct arrangement puts the k-th item of the activity's list in position k. Learners (and Vista previa) MUST see the linked blocks of a *playable* activity in those places, shuffled; the rest of the page is unchanged. In the builder the blocks are shown as placed, with a badge naming their activity and correct position.
- **FR-006**: An activity is **playable** only with at least 2 existing linked items that are not all interchangeable; non-playable activities MUST be left out of the public lesson (their blocks stay ordinary blocks in place) and cannot be checked or revealed.
- **FR-007**: Learners MUST see a shuffled arrangement that differs from the correct one (for every playable activity), and MUST be able to swap any two linked blocks of the same activity by dragging one onto the other and by a keyboard/tap alternative (select one, then the other), with each block's position announced to assistive technology (image blocks through their alt text, or "Imagen N" if decorative).
- **FR-008**: The public lesson data MUST NOT reveal the correct arrangement or the explanation to non-teachers (the initial shuffle, block order and identifiers must not hint at the answer); only the instruction and the linked blocks themselves are public.
- **FR-009**: Checking MUST be done by the server, open to everyone, and return overall right/wrong plus right/wrong per position, and the explanation only when the whole arrangement is right; interchangeable items (buttons with the same label, text blocks with the same text, image blocks with the same picture and alt text) are equivalent. Nothing is stored; retries are unlimited; a correct check locks the blocks.
- **FR-010**: After 3 wrong checks in the current visit, the page MUST offer **Mostrar respuesta**; a server-side reveal open to everyone returns the correct arrangement and the explanation (if any); the page puts every block in its correct place and locks them. The 3-try gate is page behaviour only.
- **FR-011**: For signed-in learners the sort activity MUST be a required activity for **Continuar** and take part in the page-level **Comprobar**, exactly like the other check-step activities; signed-out visitors, the teacher preview and the builder keep the activity's own Comprobar.
- **FR-012**: The activity MUST follow the existing page rules: teacher-only create/edit/delete, page block limit (the activity and each linked block count separately), row arrangement at top level, draft/publish (learners see only the published version), and slide pages.
- **FR-013**: The builder MUST show a card listing the linked items in correct order and what is missing, plus a try-it preview that checks, reveals and gives feedback exactly like the public activity, showing the linked blocks as one compact numbered row (the builder keeps the blocks in their real places); Vista previa MUST show it as learners will, shuffled in place.
- **FR-014**: All user-facing text MUST exist in every language the site supports.
- **FR-015**: Existing activities, block types, homework and pages MUST remain unchanged.

### Key Entities

- **Sort activity**: a top-level lesson page block with an instruction, an explanation and an ordered list of linked item blocks (the list order is the correct order).
- **Sort item**: an existing button, text or image block of the same page linked to exactly one activity; items showing the same content are interchangeable.
- **Position**: a place on the page occupied by one of the activity's linked blocks, numbered in page reading order; the learner's arrangement says which block sits in each position.
- **Check result**: overall right/wrong, right/wrong per position, explanation only when everything is right.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can link and order 6 existing word buttons into a sort activity in under 2 minutes.
- **SC-002**: A learner can rearrange 6 blocks and check them in under 30 seconds, by mouse, touch or keyboard alone.
- **SC-003**: In 100% of page openings, a playable activity starts in an arrangement different from the correct one.
- **SC-004**: In 100% of public lesson views, the correct arrangement and explanation are absent until a correct check or a reveal.
- **SC-005**: For a test set of arrangements (including duplicate words and mixed words/pictures spread across rows and groups), check results are correct in 100% of cases.
- **SC-006**: Existing pages, activities and homework look and behave exactly as before.

## Assumptions

- Items are linked existing blocks that stay in place (see Clarifications); the teacher's page layout decides how the sequence looks (e.g. words side by side in one row for a sentence, pictures in a group for a story), so the activity has no layout setting.
- Reordering is by **swapping** two blocks' places, because the places can be scattered across rows and groups where "shifting the others along" would not be meaningful.
- Feedback is per position (right block in that place or not); no partial score is stored or shown.
- Learners are anyone, signed in or not; nothing about their attempts is stored; signed-in progress is recorded only through the existing **Continuar**.
- Limits (10 items, 300 characters for instruction/explanation) follow the other lesson activities; item content limits are those of the linked block types.
