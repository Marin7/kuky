# Feature Specification: Lesson Page Buttons

**Feature Branch**: `064-page-buttons`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Add ability to attach buttons to a page in the page editor. The buttons don't do anything for now. The buttons should be customizable in color and size"

## Clarifications

### Session 2026-12-05

- Q: How does the teacher choose a button's color? → A: From a fixed preset palette of about 6 colors (including the site's primary color), with the label color picked automatically for readability; no free color picker.
- Q: How are buttons aligned? → A: Always centered in the text column (like image blocks); no alignment setting.
- Q: What visual style do buttons have? → A: Always a solid, filled button in the chosen color; no outline option.
- Q: How do inert buttons look to visitors? → A: Like a normal, enabled button; clicking does nothing (no disabled styling).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a customized button to a lesson page (Priority: P1)

In the page builder the teacher adds a button block to a lesson page, in the same single vertical stack as text and image blocks, so she can place it anywhere among them (for example a "Continue" button after an explanation). She types the button's label, chooses its color and its size, and sees a live preview of how it will look. She can add several buttons to the same page, each with its own label, color and size, edit them later, reorder them like any other block, and remove them.

**Why this priority**: Without the ability to create and style a button there is nothing to show; this is the core value of the feature.

**Independent Test**: Open a lesson page with one text block, add a button block labelled "Empezar", pick a color and the large size, confirm the preview matches, save, and confirm the button appears after the text block with the chosen look; edit its label, color and size and confirm the change persists after reload; reorder and remove it.

**Acceptance Scenarios**:

1. **Given** the teacher is in the page builder, **When** she adds a button block, **Then** a new block appears at the end of the page's content with a default label, default color and default size, ready to edit.
2. **Given** a button block being edited, **When** she changes the label, the color or the size, **Then** the preview updates immediately to reflect the choice.
3. **Given** a button block being edited, **When** she saves it, **Then** the label, color and size are stored and are still the same after reloading the builder.
4. **Given** a page with several blocks, **When** the teacher reorders blocks, **Then** button blocks move like text and image blocks and keep their label, color and size.
5. **Given** an existing button block, **When** the teacher removes it after confirming, **Then** the block disappears and the remaining blocks keep their relative order.
6. **Given** the teacher leaves the label empty or longer than the allowed length, **When** she tries to save, **Then** saving is refused with a clear message and nothing changes.
7. **Given** a page already holding the maximum number of blocks, **When** the teacher tries to add a button block, **Then** it is refused with a clear message (button blocks count toward the same limit as the other blocks).
8. **Given** a non-teacher user (a student or a signed-out visitor), **When** they try to create, edit, reorder or delete a button block, **Then** the action is refused.

---

### User Story 2 - Visitors see the buttons on the lesson page (Priority: P1)

A visitor opens a lesson page and sees each button inline with the other content, in the order the teacher arranged them, with the label, color and size she chose. For now the buttons are purely visual: clicking or tapping one does nothing and does not navigate or change the page. Pages without buttons look exactly as before.

**Why this priority**: Buttons are only useful if learners see them as designed, and existing pages must not regress.

**Independent Test**: Open a page with text, a small blue button, a large red button, then more text as a signed-out visitor on a desktop and a phone-sized screen; confirm the buttons appear in order with the right colors and visibly different sizes, that clicking them has no effect, and that a page without buttons is unchanged.

**Acceptance Scenarios**:

1. **Given** a page containing a button block, **When** any visitor (signed in or not) opens it, **Then** the button appears at its position among the other blocks with the chosen label, color and size.
2. **Given** buttons of different sizes, **When** the visitor views the page, **Then** the sizes are clearly distinguishable from one another.
3. **Given** a button on a page, **When** the visitor clicks or taps it, **Then** nothing happens (no navigation, no page change, no error).
4. **Given** a narrow screen, **When** the visitor views a button with a long label, **Then** the label wraps or fits within the screen without horizontal scrolling.
5. **Given** a page with no button blocks, **When** a visitor opens it, **Then** it looks and behaves exactly as before this feature.
6. **Given** the teacher edits a button, **When** a visitor next opens or reloads the page, **Then** they see the current look, never the old one.

---

### Edge Cases

- Label containing only spaces: treated as empty and refused.
- Label containing markup or special characters: shown as plain text exactly as typed, never interpreted.
- Two buttons next to each other in the stack: each appears on its own line, in order.
- Text on a button must remain readable against its chosen color (the editor offers only colors for which a readable label color is applied automatically).
- A button block whose stored color or size is not one of the supported options (for example after a future change): shown with the default look rather than breaking the page.
- Deleting a page or lesson removes its button blocks along with its other blocks.
- Two edits to the same button at once: last save wins, as with other blocks.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a button block to a lesson page in the page builder, placed in the same ordered stack as text and image blocks.
- **FR-002**: A button block MUST have a label, a color and a size, all editable after creation.
- **FR-003**: The label MUST be required (1–40 visible characters) and is plain text.
- **FR-004**: The color MUST be chosen from a fixed palette of about 6 preset colors (including the site's primary color) offered in the editor, with no free color picker, and with a sensible default for new buttons; the label color is chosen automatically so it stays readable.
- **FR-005**: The size MUST be chosen from three options — small, medium, large — with medium as the default for new buttons.
- **FR-005a**: Buttons MUST always be displayed centered in the page's text column, with no alignment setting.
- **FR-005b**: Buttons MUST always be displayed as solid, filled buttons in the chosen color, with no outline or other style option.
- **FR-006**: The editor MUST show a live preview of the button as the teacher changes its label, color or size.
- **FR-007**: The teacher MUST be able to reorder, edit and remove button blocks like any other block, with removal requiring confirmation.
- **FR-008**: Button blocks MUST count toward the page's existing block limit and be refused with a clear message when the limit is reached.
- **FR-009**: Visitors MUST see each button on the public lesson page at its position, with the stored label, color and size.
- **FR-010**: Buttons MUST NOT perform any action when clicked or tapped (no navigation, no page change); they are visual only in this feature. They MUST look like normal, enabled buttons, with no disabled styling.
- **FR-011**: Only the teacher MUST be able to create, edit, reorder or delete button blocks; visitors and students may only view them.
- **FR-012**: Invalid input (empty or over-long label, unsupported color or size) MUST be refused with a clear message and leave existing data unchanged.
- **FR-013**: Pages without button blocks MUST look and behave exactly as before.
- **FR-014**: Buttons MUST fit within the screen on phones and desktops without horizontal scrolling, and be reachable by keyboard like a normal button without triggering anything.

### Key Entities *(include if feature involves data)*

- **Button block**: A content block on a lesson page, alongside text and image blocks. Attributes: label (plain text), color (one of the supported options), size (small, medium or large), and its position in the page's stack. Belongs to exactly one lesson page and is removed with it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a button to a page, set its label, color and size, and see it saved in under 1 minute.
- **SC-002**: 100% of buttons shown to visitors match the label, color and size saved by the teacher.
- **SC-003**: The three sizes are visually distinguishable at a glance by visitors on both phone and desktop screens.
- **SC-004**: Every supported color keeps its label readable (meets standard text-contrast guidelines).
- **SC-005**: Existing pages with text and image blocks are unchanged, with zero regressions in how they appear.
- **SC-006**: Clicking a button never causes navigation, an error or any visible change on the page.

## Assumptions

- Buttons are a new block type in the existing page content stack, sharing its limit, ordering, and teacher-only editing rules; no separate area or free positioning.
- "Customizable in color" means choosing from a curated palette of preset colors (including the site's primary look), not an arbitrary color picker, so readability can be guaranteed. A free color picker is out of scope.
- "Customizable in size" means three presets (small, medium, large), not pixel values.
- Button destination/actions (links, opening pages, other behavior) are out of scope and will come in a later feature; this feature stores no destination.
- Only one label per button; no icons or images in this feature; buttons are always centered, with no alignment setting.
- Existing sign-in and teacher/student roles are reused unchanged.
