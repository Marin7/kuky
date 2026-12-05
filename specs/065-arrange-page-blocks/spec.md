# Feature Specification: Arrange Page Elements (Drag-and-Drop and Side-by-Side)

**Feature Branch**: `065-arrange-page-blocks`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Add ability to arrange elements in the page when editing lesson pages. I want to be able to resize elements as well." — split into two features: this one covers arranging (drag-and-drop and side-by-side placement); resizing is a follow-up feature.

## Clarifications

### Session 2026-12-05

- Q: What does "arrange" mean? → A: Drag-and-drop in the page builder, plus placing elements side by side in rows/columns (not free positioning).
- Q: When is an arrangement change saved? → A: Immediately on every drop or move-control action (no separate Save step); if the save fails, the arrangement reverts and an error is shown.
- Q: How is the request scoped? → A: Split in two. This feature covers arranging only; elements in the same row share the row width equally. Resizing (width and height of elements, unequal row shares) is a separate, later feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher reorders elements by dragging (Priority: P1)

In the page builder the teacher drags any element of a lesson page (text, image or button) to a new place in the page, instead of only being able to move it up or down one step at a time. While dragging she sees where the element will land, and on release the element is moved there and the new order is saved immediately, with no separate Save step.

**Why this priority**: Dragging is the core of the request and is useful on its own, even before side-by-side placement exists.

**Independent Test**: Open a page with a text block, an image and a button, drag the button to the top, save, reload the builder and the public page, and confirm the new order is identical in both.

**Acceptance Scenarios**:

1. **Given** a page with several elements in the builder, **When** the teacher drags an element toward a new position, **Then** a clear drop indicator shows where it will land.
2. **Given** a drag in progress, **When** the teacher releases the element over a valid position, **Then** the element moves there and the others keep their relative order.
3. **Given** the teacher has rearranged elements, **When** she leaves and reopens the builder, **Then** the arrangement is exactly as she left it.
4. **Given** a rearranged page, **When** any visitor (signed in or not) opens the lesson page, **Then** the elements appear in the arrangement the teacher built.
5. **Given** a drag in progress, **When** the teacher cancels (presses Escape or drops outside the page), **Then** nothing changes.
6. **Given** a very short or accidental drag, **When** it ends, **Then** nothing moves.
7. **Given** the teacher prefers not to drag (keyboard or assistive technology), **When** she uses the move controls, **Then** she can still move an element to a different position without dragging.
8. **Given** a non-teacher user (a student or a signed-out visitor), **When** they try to change the arrangement, **Then** the action is refused.

---

### User Story 2 - Teacher places elements side by side (Priority: P1)

The teacher drops an element beside another one so that they sit next to each other in the same row — for example an image next to a text block, or two buttons next to each other. Elements in the same row share the row's width equally. She can drag an element back out of a row to give it its own row again. Elements are arranged in rows and columns, never positioned freely, so they cannot overlap.

**Why this priority**: Side-by-side layout is what a single vertical stack cannot do today and is the main reason to arrange elements at all.

**Independent Test**: Drag an image beside a text block so they form one row, save, reload, and confirm both builder and public page show them side by side with equal widths; drag the image out into its own row and confirm the row splits back into two full-width rows.

**Acceptance Scenarios**:

1. **Given** two elements in separate rows, **When** the teacher drops one beside the other (on its left or right side), **Then** both sit in one row, each taking an equal share of the row width.
2. **Given** a row of two elements, **When** the teacher drops a third beside them, **Then** the row holds three elements sharing the width equally, up to the maximum per row.
3. **Given** a row already at the maximum number of elements, **When** the teacher tries to drop another element into it, **Then** that drop position is not offered (the element can only go in its own row) and she sees why.
4. **Given** a row of several elements, **When** the teacher drags one out to its own row (above or below), **Then** the row's remaining elements close the gap and share the width equally, with no overlap.
5. **Given** a row with one element left after others were moved or deleted, **When** the page is shown, **Then** that element is displayed as a normal full-width row.
6. **Given** an arrangement with side-by-side rows, **When** the teacher saves and reloads, **Then** builder and public page show the same rows and columns, in the same order.
7. **Given** side-by-side elements of different heights, **When** the row is shown, **Then** the elements are aligned at the top of the row and nothing overlaps or is cut off.

---

### User Story 3 - Visitors see the arrangement on any screen (Priority: P2)

Visitors see side-by-side elements next to each other on wide screens. On narrow screens (phones) the page stays readable: rows reflow into a single column, in the teacher's reading order (left to right, top to bottom), with no overlap, cut-off content or horizontal scrolling.

**Why this priority**: Lessons are read on phones too; a good desktop layout must not break small screens.

**Independent Test**: View a page with an image and a text block in one row, on a desktop and on a phone-sized screen; the desktop shows them side by side, the phone shows the image then the text one after the other with no horizontal scrolling.

**Acceptance Scenarios**:

1. **Given** an arranged page, **When** a visitor opens it on a wide screen, **Then** elements appear as the teacher arranged them.
2. **Given** the same page, **When** opened on a narrow screen, **Then** each row's elements stack in left-to-right order, all content is readable and there is no horizontal scrolling.
3. **Given** pages created before this feature, **When** anyone opens them (builder or public), **Then** they look exactly as before.

---

### Edge Cases

- Pages with no stored arrangement: every element is its own full-width row, exactly as today; nothing changes until the teacher rearranges.
- Adding a new element to an arranged page: it is appended as its own row at the end, without disturbing existing rows.
- Deleting an element from a row: the remaining elements close the gap; a row left with one element becomes a normal full-width row; a row left empty disappears.
- Replacing an image's file (shared library) keeps its place in the arrangement.
- Two sessions editing the same page: the last save wins, consistent with other edits.
- The existing 30-elements-per-page limit still applies; arranging never creates or removes elements.
- If saving an arrangement change fails (for example the connection drops), the page snaps back to the last saved arrangement and the teacher sees an error; no half-applied arrangement is ever shown as saved.
- While a save is in flight the leave-page warning applies, and further drags wait until it finishes.
- Dragging an element onto itself, or onto the position it already occupies, changes nothing.
- A text element placed beside others becomes narrower and its text re-wraps; text and button labels remain fully readable (nothing is clipped).
- An image placed beside others shrinks to fit its share of the row, keeping its proportions.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to move any element (text, image, button) of a lesson page to a new position in the page builder by dragging it, with a visible drop indicator showing the target position while dragging.
- **FR-002**: The teacher MUST be able to move an element to a new position without dragging (keyboard-operable or button-based move controls).
- **FR-003**: The teacher MUST be able to place an element beside another so that both are in one row, and to drag an element out of a row into its own row.
- **FR-004**: Elements in the same row MUST share the row width equally; the layout is rows and columns only — no free positioning and no overlap.
- **FR-005**: A row MUST hold at most 3 elements; drop positions that would exceed this MUST NOT be accepted and the teacher MUST be told why.
- **FR-006**: The arrangement (order, rows and which elements share a row) MUST be saved immediately on every drop or move-control action (no separate Save step), revert with an error message if the save fails, and survive reloads; the public lesson page MUST show exactly what the teacher arranged.
- **FR-007**: Existing pages MUST render exactly as they do today (each element as its own full-width row) until the teacher changes the arrangement.
- **FR-008**: On narrow screens the public page MUST reflow each row into a single column in left-to-right order, with no overlap, clipping or horizontal scrolling.
- **FR-009**: Elements in a row MUST remain fully readable: text re-wraps, images keep their proportions, button labels stay visible.
- **FR-010**: Newly added elements MUST appear as their own row at the end of the page; deleting an element MUST leave no gap, empty row or broken layout.
- **FR-011**: Only the teacher (admin) MUST be able to change the arrangement; students and signed-out visitors can only view.
- **FR-012**: An invalid arrangement (for example a row over the limit, or one that does not list exactly the page's elements) MUST be refused with a clear message and leave the page unchanged.
- **FR-013**: Cancelling a drag (Escape, dropping outside the page) MUST leave the arrangement unchanged.
- **FR-014**: Arranging MUST NOT change any element's content (text, image, alt text, caption, button label/color/size) and MUST NOT affect the existing per-page element limit.
- **FR-015**: While an arrangement save is in flight, the builder MUST show the same leave-page warning used for other unsaved edits, and MUST NOT accept another drag until the save completes.

### Key Entities *(include if feature involves data)*

- **Page element (block)**: An existing lesson page element (text, image or button); gains a place in the page's arrangement, independent of its content.
- **Row**: A horizontal group of 1–3 elements of one lesson page, in left-to-right order; rows themselves are in top-to-bottom order. Every element belongs to exactly one row.
- **Page arrangement**: The complete list of rows of a lesson page as saved by the teacher; replaced as a whole each time she changes the arrangement.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can move an element to any other position in under 10 seconds without leaving the builder.
- **SC-002**: The teacher can build a page with an image beside a text block, and a button below them, on her first attempt without help.
- **SC-003**: 100% of saved arrangements appear identically on the public page after a reload.
- **SC-004**: 100% of pre-existing pages look unchanged after the feature is released.
- **SC-005**: On screens as narrow as 360 px wide, no page shows horizontal scrolling, overlapping or clipped elements, regardless of the arrangement chosen on desktop.
- **SC-006**: Every arrangement action can also be completed without dragging (keyboard or buttons).

## Assumptions

- Applies to all three current element types (text, image, button) and to future types the same way.
- Only the teacher uses the builder; arrangement is never editable by students.
- No separate preview or draft mode; the existing save behaviour applies.
- The teacher edits on a desktop-size screen; the builder does not need full touch optimization, but the public page must work on phones.
- The 30-elements-per-page limit and all other element rules (content validation, teacher-only access) remain unchanged.
- **Out of scope (follow-up feature)**: resizing elements — changing an element's width and height, unequal shares of a row, and resetting sizes. Here, elements in a row always share the width equally and keep their natural height.
- The maximum of 3 elements per row is a reasonable default for readable lesson content; it can be revisited in the resizing follow-up.
