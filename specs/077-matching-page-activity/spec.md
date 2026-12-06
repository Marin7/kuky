# Feature Specification: Matching Activity Block

**Feature Branch**: `077-matching-page-activity`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Implement the activity of type MATCHING on the new page builder for lessons. Make sure it uses external blocks, the same as the other activities"

## Background

Homework already has a MATCHING question: two independent lists (left and right, unequal length and distractors allowed) and, for each left item, its correct right item. Lesson pages built with the page builder have no equivalent. The other lesson activities (question with answer buttons, fill-in-the-answer, multi-blank, drag-and-drop) do not own their content: they **link existing blocks of the page** that the teacher places anywhere in the layout. This feature adds a matching activity built the same way: it owns only the instruction, the explanation and the pairing, and links existing blocks as the two sides. The homework question is unchanged.

## Clarifications

### Session 2026-12-06

- Q: What are the two sides made of? → A: Either side can be a button, a text block or an image block, chosen per item (a side may mix types).
- Q: Is there a reveal for stuck learners? → A: Yes. After 3 wrong checks a **Mostrar respuesta** button fills in the correct pairs, like fill-in-the-answer.
- Q (analysis): Picking a right item already paired with another left item? → A: The new pair replaces the old one (the other left item becomes unpaired). An incomplete activity (an unpaired left item) can be saved; it is simply not playable until completed.
- Q: Can two left items share one right item? → A: No. Strictly one-to-one: each right item matches at most one left item; extra right items are distractors.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher builds a matching activity from existing blocks (Priority: P1)

The teacher lays out blocks on a lesson page (e.g. Spanish words as buttons in one column, Romanian translations as text blocks or pictures in another, in any rows or groups she likes). She adds a matching activity, links some existing buttons, text blocks or image blocks as the **left items** and some as the **right items**, and for each left item chooses its correct right item. Right items may outnumber left ones (distractors). She may add an instruction and an explanation.

**Why this priority**: Without authoring there is nothing for visitors to do.

**Independent Test**: Add 3 left buttons and 4 right blocks (a mix of buttons, text and images), add the activity, link them, choose the pairs, save, reload the builder and verify links and pairs persisted.

**Acceptance Scenarios**:

1. **Given** the builder, **When** the teacher adds a matching activity, **Then** an empty draft is created at the top level and its editor opens.
2. **Given** buttons, text blocks and image blocks on the page not linked to any activity, **When** the teacher links them as left or right items, **Then** they show a badge naming their role and activity, and a block already linked to another activity cannot be picked.
3. **Given** linked left items, **When** the teacher picks each one's correct right item, **Then** two left items cannot share the same right item.
4. **Given** a linked block is deleted (or its group is), **When** the builder reloads, **Then** it disappears from the activity and from the pairs; deleting the activity never deletes the linked blocks.
5. **Given** a theory lesson page, **When** the builder opens, **Then** the add button is hidden; the activity is never allowed inside a group.

---

### User Story 2 - Visitor matches the items and checks (Priority: P1)

A visitor sees the linked blocks where the teacher placed them. They click a left item, then a right item, to pair them (visibly paired, can be undone or changed), and press **Comprobar** once every left item is paired. Feedback is overall right or wrong, plus which pairs are wrong; unlimited retries; a fully right check locks the pairs and shows the explanation. Nothing is stored; a reload resets.

**Why this priority**: This is the value delivered to students.

**Independent Test**: Open the public lesson, pair some wrongly, check, fix, check again, reload.

**Acceptance Scenarios**:

1. **Given** a playable activity, **When** the visitor pairs every left item with a distinct right item, **Then** **Comprobar** becomes enabled.
2. **Given** all pairs correct, **When** checked, **Then** positive feedback and the explanation (if any) appear and pairs lock.
3. **Given** some pair wrong, **When** checked, **Then** wrong pairs are flagged, right ones stay marked, and the visitor can change them and retry.
4. **Given** three wrong checks in the current visit, **When** the visitor looks at the activity, **Then** a **Mostrar respuesta** button appears; using it places every left item with its correct right item, shows the explanation (if any) and locks the pairs.
5. **Given** public lesson data inspected by a non-teacher, **Then** it never contains the correct pairs or the explanation (until a check or reveal).
6. **Given** an activity that is not playable, **When** a visitor opens the lesson, **Then** it is left out and its blocks stay ordinary, non-selectable blocks.
7. **Given** keyboard or screen-reader use, **Then** every item (whatever its block type) is focusable, announces its pairing state, and pairing works without a mouse; an image item is announced through its alt text (or a generic name if decorative).
8. **Given** linked text or image blocks on the page, **When** the activity is playable, **Then** those blocks behave as selectable items only for that activity and keep their normal look otherwise.

---

### User Story 3 - Teacher previews the activity in the builder (Priority: P2)

The activity card lists linked labels and what is missing, and offers a try-it preview behaving like the public one.

**Independent Test**: Try right and wrong pairings in the preview; verify an incomplete activity lists what is missing.

**Acceptance Scenarios**:

1. **Given** a configured activity, **When** the teacher tries it, **Then** feedback matches what visitors see.
2. **Given** an incomplete activity, **Then** the card says what is missing (e.g. a left item without a pair).

---

### Edge Cases

- More than 10 left or more than 10 right items → refused (`ACTIVITY_FULL`-style error).
- A linked block is not a button, text block or image block of the same page, or is linked to another activity of any kind → refused.
- A linked text block is rich text: its whole content is the item; visitors cannot edit it.
- A linked image block with empty alt text is announced with a generic name ("Imagen N").
- A right item chosen as correct for a left item is not among the linked right items → refused.
- Right item reused as the match of two left items, or a visitor using one right item twice → wrong / not allowed.
- Linked block disappears: it is dropped from the activity; the activity is hidden if it stops being playable.
- Page already at its block limit → creation refused with the existing error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The builder MUST offer **add matching activity** at the top level of a lesson page (not inside groups, not on theory lessons), creating an empty draft and opening its editor.
- **FR-002**: The activity MUST store an optional instruction (≤ 300), an optional explanation (≤ 300), 0–10 left items and 0–10 right items (distinct existing button, text or image blocks of the same page; each side may mix types), and for each left item at most one correct right item, each right item used at most once.
- **FR-003**: Saving MUST refuse (422) ids that are not button, text or image blocks of the same page, ids already linked to another activity of any kind, and pairs referencing non-linked items; over 10 per side → 409.
- **FR-004**: Deleting a linked block (or its group) MUST remove it and its pairs from the activity; deleting the activity MUST NOT delete blocks; moving/rearranging MUST NOT change links.
- **FR-005**: An activity is playable only with ≥ 2 existing left items, each with a correct existing right item, and at least as many right items as left; non-playable activities are omitted from the public lesson (their blocks stay ordinary, non-selectable blocks) and cannot be checked.
- **FR-006**: The public lesson MUST tag each linked block of a playable activity with its activity and role (left/right) and expose the instruction only; correct pairs and explanation MUST NOT reach non-teachers except through a check or an explicit reveal.
- **FR-007**: Visitors MUST be able to pair left and right items by selecting one of each, change or undo pairs, with each right item used by at most one left item; **Comprobar** is enabled only when every left item is paired.
- **FR-008**: Checking MUST be server-side, open to everyone, return overall and per-pair right/wrong, and the explanation only when everything is right; nothing is stored; retries are unlimited; a fully right check locks the pairs.
- **FR-008a**: After 3 wrong checks the page MUST offer **Mostrar respuesta**; a server-side reveal, open to everyone, returns the correct pair for every left item plus the explanation (if any); the page then shows them and locks the pairs. The 3-try gate is page behaviour only, not enforced by the server; a non-playable activity cannot be revealed.
- **FR-009**: The builder MUST show linked-block badges, a card summary of what is missing, and a try-it preview that behaves like the public activity.
- **FR-010**: The activity MUST count toward the page block limit, follow the teacher-only creation/edit/delete rules and the same arrangement rules as other activities.
- **FR-011**: User-facing text MUST exist in all languages the site supports.
- **FR-012**: The homework MATCHING question and all existing activities MUST remain unchanged.

### Key Entities

- **Matching activity**: a top-level page block with instruction, explanation, ordered left items, right items and the left→right pairing.
- **Left / right item**: an existing button, text or image block of the page linked to exactly one activity in that role.
- **Check result**: overall right/wrong, per-left-item right/wrong, explanation only when all right.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build a 4-pair matching activity from existing blocks in under 4 minutes.
- **SC-002**: A visitor can pair 5 items and see which pairs are wrong in a single check step.
- **SC-003**: In 100% of public lesson views, correct pairs and explanations are absent until a fully correct check or a reveal.
- **SC-004**: For a test set of pairings, check results are correct in 100% of cases, including distractors and duplicate use.
- **SC-005**: Existing pages, homework matching questions and other activities look and behave as before.

## Assumptions

- Items are existing button, text or image blocks (the visitor sees the button/text content or the picture); other block types (text boxes, activities, groups) cannot be items. Blocks inside a group can be linked.
- Visitors are anyone, signed in or not; no grading or progress is stored.
- The reveal gate (3 wrong checks) resets on reload; no partial score, only per-pair right/wrong.
- Pair-by-selection (click left, click right) is the interaction; dragging or connector lines are out of scope.
- Distractors (extra right items) are allowed, extra left items without a pair are not.
