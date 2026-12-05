# Feature Specification: Lesson Page Text Inputs

**Feature Branch**: `067-lesson-text-inputs`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Add textboxes in the lesson's pages where the user can write an input text. It will later on be used for activities, right now, it doesn't do anything"

## Clarifications

### Session 2026-12-05

- Q: Should the teacher choose short or long answer per input? → A: No; every text input is always a single-line box (no multi-line variant).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a text input to a lesson page (Priority: P1)

In the page builder the teacher adds a text input block to a lesson page, in the same ordered content as text, image and button blocks, so she can place it anywhere among them (for example below an instruction such as "Escribe una frase con el verbo ser"). She can optionally give it a short label shown above the box. She sees a live preview, can add several inputs to the same page, edit them later, arrange them (including side by side in a row) and remove them like any other block.

**Why this priority**: Without the ability to place a text input on a page there is nothing for learners to type into; this is the foundation for later activities.

**Independent Test**: Open a lesson page with one text block, add a text input labelled "Tu respuesta", confirm the preview shows a single-line box with the label, save, and confirm it appears after the text block; edit the label, reload and confirm the change persisted; move it into a row beside another block, then remove it.

**Acceptance Scenarios**:

1. **Given** the teacher is in the page builder, **When** she adds a text input block, **Then** a new block appears as its own row at the end of the page with default settings (no label), ready to edit.
2. **Given** a text input block being edited, **When** she changes the label, **Then** the preview updates immediately.
3. **Given** a text input block being edited, **When** she saves it, **Then** the label is stored and are the same after reloading the builder.
4. **Given** a page with several blocks, **When** the teacher reorders or arranges blocks, **Then** text input blocks move like any other block and keep their settings.
5. **Given** an existing text input block, **When** the teacher removes it after confirming, **Then** it disappears and the remaining blocks keep their relative order.
6. **Given** a label longer than the allowed length, **When** she tries to save, **Then** saving is refused with a clear message and nothing changes.
7. **Given** a page already holding the maximum number of blocks, **When** the teacher tries to add a text input block, **Then** it is refused with a clear message (text inputs count toward the same limit as other blocks).
8. **Given** a non-teacher user (a student or signed-out visitor), **When** they try to create, edit, arrange or delete a text input block, **Then** the action is refused.

---

### User Story 2 - Visitors can type into the text inputs on a lesson page (Priority: P1)

A visitor opens a lesson page and sees each text input where the teacher placed it, with its label (if any). They can click into the box and type; the text they type stays visible while they remain on the page. For now nothing is done with the text: it is not submitted, saved, checked or shown to anyone else, and no message or result appears. Pages without text inputs look exactly as before.

**Why this priority**: The feature's value is that learners can type into the boxes; it must also not regress existing pages.

**Independent Test**: As a signed-out visitor on desktop and phone-sized screens, open a page with a text block and two text inputs; type in both, confirm the text appears as typed and nothing else happens (no request visible to the user, no message); confirm a page with no inputs is unchanged.

**Acceptance Scenarios**:

1. **Given** a page containing a text input block, **When** any visitor (signed in or not) opens it, **Then** the box appears at its position, with its label if one was set.
2. **Given** a visible text input, **When** the visitor types in it, **Then** the characters appear as typed.
3. **Given** the visitor typed something, **When** they navigate to another page of the same lesson and back, **Then** nothing is promised about the typed text; it may be cleared, and no error or warning is shown.
4. **Given** a text input, **When** the visitor presses Enter in the box, **Then** nothing is submitted and the page does not change.
5. **Given** a narrow screen, **When** the visitor views a text input (alone or in a row with others), **Then** it fits within the screen without horizontal scrolling.
6. **Given** a page with no text input blocks, **When** a visitor opens it, **Then** it looks and behaves exactly as before.
7. **Given** the teacher edits an input's label, **When** a visitor next opens the page, **Then** they see the current version.

---

### Edge Cases

- Label containing markup or special characters: shown as plain text exactly as typed, never interpreted.
- Visitor types very long text: accepted up to a generous maximum length (see FR-009); the page layout does not break.
- Visitor pastes text with line breaks into the box: line breaks are flattened to spaces, so it stays one line.
- Text typed into an input is never sent anywhere, so it cannot be seen by the teacher or other users, and is lost on reload.
- Several inputs on one page: each keeps its own typed text independently.
- Deleting a page or lesson removes its text input blocks along with its other blocks.
- Two edits to the same block at once: last save wins, as with other blocks.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add a text input block to a lesson page in the page builder, as part of the same ordered, row-arranged content as text, image and button blocks.
- **FR-002**: A text input block MUST have an optional label (plain text, up to 100 characters), editable after creation. Every input is a single-line box; there is no multi-line variant. New blocks default to no label.
- **FR-003**: The editor MUST show a live preview of the input as the teacher changes its settings.
- **FR-004**: The teacher MUST be able to reorder, arrange (including side by side in rows), edit and remove text input blocks like any other block, with removal requiring confirmation.
- **FR-005**: Text input blocks MUST count toward the page's existing block limit and be refused with a clear message when the limit is reached.
- **FR-006**: Visitors MUST see each text input on the public lesson page at its position, with its label if set, and MUST be able to type into it.
- **FR-007**: Text typed by visitors MUST NOT be submitted, stored, checked or displayed anywhere else in this feature; the inputs have no other effect, and pressing Enter or any other key MUST NOT trigger navigation or page changes.
- **FR-008**: Only the teacher MUST be able to create, edit, arrange or delete text input blocks; visitors and students may only view and type into them.
- **FR-009**: Typed text MUST be limited to a generous maximum (2,000 characters); the box stops accepting characters beyond it.
- **FR-010**: Invalid teacher input (over-long label) MUST be refused with a clear message and leave existing data unchanged.
- **FR-011**: Pages without text input blocks MUST look and behave exactly as before.
- **FR-012**: Inputs MUST fit within the screen on phones and desktops without horizontal scrolling, and be usable by keyboard; when a label is set it MUST be associated with its box so assistive technology announces it, and an input without a label MUST still have an accessible name.

### Key Entities *(include if feature involves data)*

- **Text input block**: A content block on a lesson page, alongside text, image and button blocks. Attributes: optional label (plain text), and its position/row in the page's layout. Belongs to exactly one lesson page and is removed with it. It stores no visitor-typed text.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a text input to a page, set its label, and see it saved in under 1 minute.
- **SC-002**: 100% of text inputs shown to visitors match the label saved by the teacher.
- **SC-003**: A visitor can click into any text input and see typed characters appear immediately, on both phone and desktop screens.
- **SC-004**: Typing in or pressing Enter within a text input never causes navigation, an error, or any visible change other than the typed text.
- **SC-005**: Existing pages with text, image and button blocks are unchanged, with zero regressions in how they appear.

## Assumptions

- Text inputs are a new block type in the existing page content (shared limit, ordering, row arrangement and teacher-only editing rules); no separate area or free positioning.
- Because the user said inputs do "nothing" for now, visitor-typed text is neither saved nor sent anywhere and may be lost on reload; saving answers, checking them and teacher feedback belong to the later activities feature.
- An optional label is included as the minimum configuration to make a box understandable; a multi-line variant may come with later activities; placeholders, required flags, correct answers and character counters are out of scope.
- The 2,000-character cap is a sensible default matching existing free-text answer limits.
- Existing sign-in and teacher/student roles are reused unchanged; anyone who can view the page can type in the box.
