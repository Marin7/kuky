# Feature Specification: Group Blocks on a Lesson Page

**Feature Branch**: `068-group-page-blocks`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "In the Page editor, I want to be able to place multiple blocks inside the same block, like have the ability to group 4 items inside one block."

## Clarifications

### Session 2026-12-05

- Q: How should a group's contents be shown? → A: A visible frame around the group on both the builder and the public page (the builder also shows a "Grupo · n/10" header and drop zone).
- Q: What happens to a group's elements when the group is deleted? → A: Two choices — delete the group with its contents (confirmed, with the count), or ungroup (elements become top-level blocks in place).
- Q: Can the teacher change how elements are laid out inside a group? → A: Superseded (see Revision below): elements inside a group are arranged in rows of 1–2, side by side or one under another.

### Revision 2026-12-05 (after first implementation)

- A group holds up to **10** elements (was 4); the overall limit is **100** blocks per page (was 30).
- Inside a group, elements can be placed **two per row** (side by side) as well as one under another; rows inside a group follow the same rules as the page rows but with at most 2 elements per row.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher groups several elements into one block (Priority: P1)

In the page builder the teacher adds a **group** block: a single block on the page that holds several other elements (text, images, buttons, text inputs) together, up to 10, laid out one under another or two side by side. For example, one group can hold an instruction text, an image, a text input and a button, so they behave as one unit on the page. She can put elements into a group, take them out, reorder them inside it, edit and delete them, and move the whole group around the page (including side by side with other blocks in a row) like any other block.

**Why this priority**: This is the whole feature: without being able to place elements inside a group there is nothing to deliver.

**Independent Test**: In the builder, add a group, put a text, an image, a text input and a button into it, confirm the group shows all four, save, reload and confirm all four are still inside the group in the same order; then move the group as a whole and confirm its contents move with it.

**Acceptance Scenarios**:

1. **Given** the teacher is in the page builder, **When** she adds a group block, **Then** an empty group appears as its own row at the end of the page, ready to receive elements.
2. **Given** an empty or non-full group, **When** she adds a new element (text, image, button or text input) into it, **Then** the element appears inside the group after the existing ones.
3. **Given** an existing standalone block on the page, **When** she moves it into a group (by drag-and-drop or a move button), **Then** it becomes part of that group and disappears from the page's top level.
4. **Given** an element inside a group, **When** she moves it out, **Then** it becomes a normal top-level block again, as its own row, keeping its content.
5. **Given** a group with several elements, **When** she reorders them inside the group, **Then** the new order is kept after saving and reloading.
6. **Given** a group, **When** she edits or deletes an element inside it, **Then** it works exactly as for a top-level block and the remaining elements keep their relative order.
7. **Given** a group that already holds 10 elements, **When** she tries to add or move another element into it, **Then** this is refused with a clear message and nothing changes.
8. **Given** a group, **When** she tries to put another group inside it, **Then** this is refused (groups cannot be nested).
9. **Given** a group, **When** she chooses to delete the group together with its contents, **Then** she is told how many elements will be deleted too, and after confirming the group and everything in it are removed.
9a. **Given** a group with elements, **When** she chooses to ungroup it, **Then** the group disappears and its elements become top-level blocks, each as its own row, in the same order, at the position the group had; no element is lost.
10. **Given** a non-teacher user (a student or a signed-out visitor), **When** they try to create, edit, arrange or delete a group or its contents, **Then** the action is refused.

---

### User Story 2 - Visitors see a group as one unit (Priority: P1)

A visitor opens a lesson page and sees each group where the teacher placed it, enclosed in a visible frame, with its elements shown together in the teacher's order, stacked vertically inside the frame. A group takes part in the page's row layout like a single block (alone, or sharing a row with up to two other blocks). Pages without groups look exactly as before.

**Why this priority**: The grouping only matters if learners see the result correctly, and existing pages must not regress.

**Independent Test**: As a signed-out visitor on desktop and phone-sized screens, open a page with a group holding four elements and a second block next to it; confirm the group's elements appear together in order, text boxes can be typed into, and a page with no groups is unchanged.

**Acceptance Scenarios**:

1. **Given** a page containing a group, **When** any visitor opens it, **Then** the group's elements appear together inside a visible frame, in the teacher's order, at the group's position.
2. **Given** a group in a row with other blocks, **When** the screen is wide enough, **Then** it takes its equal share of the row like any other block; on narrow screens everything stacks into one column.
3. **Given** a group containing a text input, **When** a visitor types in it, **Then** it behaves as a text input outside a group does.
4. **Given** an empty group, **When** a visitor opens the page, **Then** nothing visible is shown for it (no empty frame or error).
5. **Given** a page with no groups, **When** a visitor opens it, **Then** it looks and behaves exactly as before.
6. **Given** the teacher changes a group's contents, **When** a visitor next opens the page, **Then** they see the current version.

---

### Edge Cases

- Page block limit: elements inside groups count toward the page's existing maximum number of blocks, and the group block itself counts as one; reaching the limit refuses further additions with a clear message.
- Dragging a block that is the last element of a group out of it leaves an empty group (kept, not auto-deleted).
- Moving an element between two different groups works as a single move; if the target is full the move is refused and the element stays where it was.
- Deleting a page or a lesson also removes its groups and their contents, as for other blocks.
- Two teacher sessions editing the same group at once must not corrupt the order or exceed the limit of 10; the last save wins for content.
- Existing pages saved before this feature are unaffected: every existing block remains a top-level block.
- A failed save of a move (network error) restores the previous arrangement and shows an error.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a group block to a lesson page, alongside text, image, button and text input blocks, in the same arrangement of rows.
- **FR-002**: A group MUST hold between 0 and 10 elements; attempts to exceed 10 MUST be refused with a clear message.
- **FR-003**: A group MUST accept text, image, button and text input elements; groups MUST NOT contain other groups.
- **FR-004**: The teacher MUST be able to add a new element directly into a group, move an existing top-level block into a group, and move an element out of a group back to the page's top level.
- **FR-005**: The teacher MUST be able to move an element from one group to another.
- **FR-006**: The teacher MUST be able to reorder the elements inside a group, and the order MUST persist.
- **FR-007**: Elements inside a group MUST be editable and deletable with the same options as top-level blocks.
- **FR-008**: A group MUST be movable and arrangeable as a single block (reorder, new row, side by side with other blocks), carrying its elements with it.
- **FR-009**: Deleting a group MUST offer two choices: "delete the group and its contents" (MUST delete its elements, after an explicit confirmation stating how many) and "ungroup" (MUST remove only the group and turn its elements into top-level blocks, each as its own row, in order, at the group's position).
- **FR-017**: Ungrouping MUST never exceed or be refused by the page block limit (it only removes the group block itself).
- **FR-010**: Elements inside groups MUST count toward the page's existing total block limit.
- **FR-011**: Only the teacher MUST be able to create, edit, arrange or delete groups and their elements; everyone else MUST be refused.
- **FR-012**: Each arrangement change (moving into/out of/between groups, reordering inside a group) MUST be saved immediately, and a failed save MUST revert the display and show an error.
- **FR-013**: Visitors, signed in or not, MUST see a group's elements together, in the teacher's order, in rows of one or two elements inside the group's share of the row (two per row sit side by side on screens wide enough, one under another on phones).
- **FR-014**: An empty group MUST render nothing visible to visitors (no empty frame).
- **FR-016**: A group MUST be enclosed in a visible frame, both in the page builder and on the public page; the builder MUST additionally show a "Grupo · n/10" header with the element count and a clear drop area.
- **FR-015**: Existing pages and blocks MUST be unchanged by this feature: no page created before it looks or behaves differently.

### Key Entities

- **Group block**: A block on a lesson page that holds 0–10 other elements. It has a position among the page's blocks like any other block and takes part in the row arrangement.
- **Grouped element**: A text, image, button or text input block that belongs to a group instead of the page's top level; has a position within its group. Cannot be a group itself.
- **Lesson page**: Owns the top-level blocks (including groups) and, through them, the grouped elements.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can build a group of four elements (e.g. text, image, text input, button) on a page in under 3 minutes.
- **SC-002**: 100% of groups saved with up to 10 elements show the same elements in the same order after a reload, in the builder and on the public page.
- **SC-003**: No attempt to put a 5th element or a nested group into a group ever succeeds.
- **SC-004**: 100% of existing pages without groups look and behave identically before and after the feature.
- **SC-005**: Visitors on phone-sized screens can view and use every group without horizontal scrolling.
- **SC-006**: Every arrangement change is persisted without the teacher having to press a separate save button, and a failed save never leaves the screen showing an arrangement that was not saved.

## Assumptions

- 10 elements is the fixed maximum per group, and 100 blocks the fixed maximum per page; the teacher cannot configure them.
- Inside a group, elements are arranged in rows of 1–2 (side by side or one under another); inner rows work like the page rows but are capped at 2 per row, and a group never contains another group.
- A group has a simple visible frame but no title, background or other styling the teacher can configure for now (titles and colors could be a later feature).
- Groups are one level deep only (no nesting).
- A group counts as one block toward the page limit, and each element inside counts as well.
- Public visibility follows existing rules: lesson content is visible to everyone and only the teacher can author it.
- What visitors type in text inputs inside groups stays client-side only, as for text inputs elsewhere.
