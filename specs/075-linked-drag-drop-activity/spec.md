# Feature Specification: Linked Drag-and-Drop Activity

**Feature Branch**: `075-linked-drag-drop-activity`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Linked drag-and-drop activity: let a drag-and-drop activity use existing blocks as its draggable items and its drop targets instead of owning chips and blanks inside its own content."

## Background

Today's drag-and-drop activity (spec 072) is self-contained: its word bank, its blanks (or pictures) and the accepted words per blank all live inside the activity. The teacher cannot build the page first (buttons and text boxes laid out freely in rows, in groups, beside text and images) and then say "these existing buttons are the draggable items and these existing text boxes are the places to drop them". Spec 074 gave the select-one-option activity exactly this ability for buttons; this feature brings the same idea to drag and drop. The existing self-contained drag-and-drop activity stays as it is.

## Clarifications

### Session 2026-12-06

- Q: Can one item be used more than once? → A: No. Each item sits in one target at a time; dropping it on another target moves it (it is not duplicated).
- Q: How does a visitor take an item back out of a target? → A: Activating a filled target (click, tap, Enter) empties it and frees the item; dragging an item onto another target also moves it.
- Q: What does a linked text box's own label do? → A: It stays visible as a caption above the box; the box shows the placed item's text, or a "drop here" hint when empty.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Turn existing buttons and text boxes into a drag-and-drop activity (Priority: P1)

A teacher has already built a page with several ordinary buttons and text boxes (in rows, beside text or images, or inside groups). She adds a "drag with blocks" activity, picks 2–10 of the buttons as the draggable items and 1–10 of the text boxes as the drop targets, and chooses which item(s) each target accepts. All blocks stay exactly where she placed them.

**Why this priority**: This is the whole point of the feature.

**Independent Test**: In the builder, create three buttons (one inside a group) and two text boxes, add the activity, link them, set accepted items; open the public lesson and complete the activity from the blocks' original positions.

**Acceptance Scenarios**:

1. **Given** a page with unlinked buttons and text boxes, **When** the teacher adds the activity and links 3 buttons as items and 2 text boxes as targets, **Then** the activity shows their labels in order and the blocks keep their positions in the page layout.
2. **Given** the picker, **When** it opens, **Then** only unlinked buttons are offered as items and only unlinked text boxes as targets; blocks already linked to any other activity (of any kind) are not offered.
3. **Given** an activity with 10 items (or 10 targets), **When** the teacher tries to link an 11th, **Then** it is refused with a clear "activity full" error.
4. **Given** a target, **When** the teacher chooses its accepted items, **Then** 1–10 distinct linked items can be chosen; an item may be accepted by several targets.
5. **Given** the teacher rearranges linked blocks (rows, groups, move buttons, drag and drop), **When** the layout saves, **Then** links and accepted items are unchanged.
6. **Given** the activity block, **When** the teacher adds it, **Then** it can only be created at the top level of the page (never inside a group) and never contains blocks.

---

### User Story 2 - Visitor drags buttons onto text boxes placed anywhere (Priority: P1)

A visitor sees the activity's instruction (if any) and the linked buttons and text boxes where the teacher put them. The buttons can be dragged (mouse or touch), or selected and then tapped/activated on a target (keyboard and screen reader), onto the text boxes; a target shows the label of the item placed on it. A linked text box is a drop target, not a typing field. **Comprobar** is enabled once every target is filled; the result (right/wrong, plus the explanation when present) appears in the activity block. Nothing is stored; a reload resets it.

**Why this priority**: The visitor experience is the value delivered to students.

**Independent Test**: Open the public lesson; drag items onto targets (including items/targets inside a group), check a wrong then a right arrangement, verify feedback, then reload and verify reset.

**Acceptance Scenarios**:

1. **Given** a playable activity, **When** the visitor drags a linked button onto a linked text box, **Then** the text box shows that item's label.
2. **Given** any target is empty, **When** the visitor looks at **Comprobar**, **Then** it is disabled; once every target is filled it is enabled.
3. **Given** a full arrangement, **When** the visitor checks, **Then** the server decides: right shows positive feedback (plus the explanation if non-empty) in the activity block; wrong shows negative feedback and the visitor may rearrange and retry.
4. **Given** a keyboard or screen-reader user, **When** they select an item and then activate a target, **Then** the item is placed exactly as with dragging.
5. **Given** buttons or text boxes not linked to any activity, **When** the visitor interacts with them, **Then** buttons do nothing and text boxes accept typing, as today.
6. **Given** the public lesson data inspected by a non-teacher, **When** viewed, **Then** it never reveals which items each target accepts or the explanation; it only tells each linked block which activity it belongs to and whether it is an item or a target.
7. **Given** an activity that is not playable (fewer than 2 items, no target, or a target without an accepted item), **When** a visitor opens the lesson, **Then** the activity is left out and its linked blocks appear as ordinary blocks (inert button, free-typing text box).

---

### User Story 3 - Keep links consistent when blocks are deleted or moved (Priority: P2)

Deleting or moving blocks never leaves the activity pointing at something that no longer exists, and never deletes content the teacher did not ask to delete.

**Why this priority**: Protects teacher work and data integrity, but only matters once links exist.

**Independent Test**: Link blocks, then delete a linked item, a linked target, a group containing linked blocks, and the activity; verify the resulting links and that the other blocks remain.

**Acceptance Scenarios**:

1. **Given** a linked item, **When** the teacher deletes that button, **Then** it is unlinked and removed from every target's accepted items.
2. **Given** a linked target, **When** the teacher deletes that text box, **Then** it is unlinked from the activity along with its accepted items.
3. **Given** a group containing linked blocks, **When** the group is deleted, **Then** those blocks are unlinked the same way.
4. **Given** the activity, **When** the teacher deletes it, **Then** all its linked blocks remain, unlinked, as ordinary blocks.
5. **Given** an item/target is moved between rows or groups, **When** saved, **Then** it remains linked.

---

### User Story 4 - Builder guidance and preview (Priority: P2)

Linked blocks show a badge ("Elemento de una actividad" / "Destino de una actividad") naming their activity. The activity card lists linked labels, says what is still missing (fewer than 2 items, no target, a target without an accepted item) and offers a try-it preview.

**Why this priority**: Makes the feature understandable and prevents publishing broken activities silently.

**Independent Test**: Build an incomplete activity, read the missing-items hint, complete it, and try the preview.

**Acceptance Scenarios**:

1. **Given** an incomplete activity, **When** the teacher views its card, **Then** each missing requirement is listed.
2. **Given** a complete activity, **When** the teacher uses the try-it preview, **Then** it behaves like the public version using the teacher's own answers, without any network check of hidden data being exposed to visitors.
3. **Given** a linked block, **When** shown in the builder, **Then** its badge names the activity and its role.

### Edge Cases

- A block linked to one activity cannot be linked to another (of any kind, including the select-one-option activity from spec 074).
- Only buttons can be items and only text boxes can be targets; blocks from another page are refused.
- An accepted item must be one of the activity's linked items; unlinking an item removes it from accepted lists; if a target ends up with no accepted item the activity becomes non-playable.
- A visitor submits the wrong number of placements, or an unknown item: wrong count is rejected; an empty target or unknown item is simply wrong. Unknown or non-playable activity: not found.
- The 100-block page limit counts the activity and each linked block independently; pages already over the limit keep working.
- Theory lessons are unaffected (they do not offer these blocks).
- Existing self-contained drag-and-drop activities keep working unchanged; they are not converted.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Teachers MUST be able to add a new kind of drag-and-drop activity that uses existing page blocks instead of owning its own items and blanks; it exists only at the top level of a page and never contains blocks.
- **FR-002**: The activity MUST hold an optional instruction, an optional explanation (≤ 300 characters), an ordered list of 2–10 linked items, an ordered list of 1–10 linked targets, and for each target 1–10 distinct accepted items.
- **FR-003**: Only button blocks MUST be linkable as items and only text-box blocks as targets, and only blocks of the same page; items/targets may be top level or inside groups.
- **FR-004**: A block MUST belong to at most one activity of any kind; blocks already linked MUST NOT be offered and MUST be refused if submitted.
- **FR-005**: Exceeding 10 items or 10 targets MUST be refused with a clear error; accepted items outside the linked items MUST be refused as invalid input.
- **FR-006**: Moving or rearranging linked blocks MUST NOT change any link or accepted item.
- **FR-007**: Deleting a linked block (directly or through its group) MUST unlink it and remove it from accepted lists; deleting the activity MUST unlink but never delete its blocks.
- **FR-008**: An activity MUST count as playable only with ≥ 2 existing items, ≥ 1 existing target and every target having ≥ 1 existing accepted item; non-playable activities MUST be left out of the public lesson, their blocks showing as ordinary blocks, and checking them MUST report not found.
- **FR-009**: In the public lesson, each item MUST sit in at most one target at a time (placing it on another target moves it) and each target holds one item; activating a filled target MUST empty it and free the item; linked buttons MUST be draggable (mouse and touch) and selectable-then-placeable (keyboard/screen reader); linked text boxes MUST act as drop targets that keep their own label visible as a caption, show the placed item's text (or a "drop here" hint when empty) and MUST NOT accept typing.
- **FR-010**: **Comprobar** MUST be disabled until every target is filled; checking MUST be decided by the server, MUST show right/wrong in the activity block and the explanation (when non-empty and right), and MUST allow unlimited retries.
- **FR-011**: Public data MUST NOT reveal accepted items or the explanation; for each linked block it MUST carry only the owning activity and the block's role (item or target).
- **FR-012**: The server check MUST take the visitor's placements in target order, one entry per target; a wrong number of entries MUST be rejected as invalid input, an empty entry or unknown item is simply wrong, matching is by item identity (never by label).
- **FR-013**: Nothing visitors do MUST be stored; a reload MUST reset the activity. Unlinked buttons and text boxes MUST behave as today.
- **FR-014**: The builder MUST let the teacher pick, unlink and reorder items and targets, choose accepted items per target, show a role badge naming the activity on each linked block, list what is missing on the activity card, and offer a try-it preview.
- **FR-015**: Visible text MUST be available in Spanish, English and Romanian.
- **FR-016**: The project documentation and API contract MUST be updated to describe this feature.

### Key Entities

- **Linked drag-and-drop activity**: top-level page block with instruction, explanation, ordered linked items, ordered linked targets and, per target, accepted items.
- **Item**: an existing button block linked to exactly one activity as a draggable item.
- **Target**: an existing text-box block linked to exactly one activity as a drop target.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can turn a page of existing buttons and text boxes into a working drag-and-drop activity in under 5 minutes without recreating any block.
- **SC-002**: 100% of items and targets stay linked after any rearrangement of the page layout, and 100% of deletion cases leave no dangling link.
- **SC-003**: Public lesson data contains no accepted items or explanation for any linked activity (verified for every state: complete, incomplete, in groups).
- **SC-004**: A visitor can complete the activity with mouse, touch, or keyboard only, in each case with the same right/wrong outcome.
- **SC-005**: All existing self-contained drag-and-drop and select-one-option activities behave identically before and after this feature.

## Assumptions

- This is a new activity kind distinct from the self-contained drag-and-drop activity (which is left untouched), rather than a mode inside it.
- The dragged button stays where the teacher placed it and is shown as placed; the same item may be *accepted* by several targets, but a visitor can hold it in only one at a time.
- After a right check, the arrangement locks (items can no longer be moved) as in spec 074; after a wrong check the visitor may keep rearranging and retry.
- Limits mirror spec 072 (1–10 accepted items per target) and spec 074 (error style for overflow).
- The try-it preview compares locally against the teacher's own data, as in spec 074.
- Out of scope: migrating existing drag-and-drop activities, linking fill-in-the-answer or true/false to text boxes, storing attempts or progress, new activity types, draft/preview.
