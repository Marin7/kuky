# Feature Specification: Import Page Activities from JSON

**Feature Branch**: `090-activity-json-import`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Create an importer for page activities inside the control panel. The teacher or myself can use Claude to generate an activity as a JSON and we go to the production control panel, simply paste the JSON of the activity there in order to create it."

## Background

Lesson pages offer eight kinds of activity (question with answer buttons/pictures, fill-in-the-answer, multi-blank, drag-and-drop with blocks, matching, sort, classify, find-the-errors). Building one by hand in the page builder takes many steps, because every activity **links existing blocks of the page**: the teacher first creates the buttons, text blocks, text boxes or groups, arranges them in rows, then adds the activity and links each block, marks the right answers, and so on. A ten-item matching activity is dozens of clicks.

An AI assistant (Claude) is good at writing the *content* of an exercise ("10 Spanish verbs and their Romanian translations, as a matching activity"). This feature lets the teacher (or the site owner) ask Claude for an activity in a documented JSON format, paste that JSON into the page builder of the production control panel, see what will be created, and create it in one step: the activity **and** all the blocks it links, already arranged and linked, as a draft of that page.

## Clarifications

### Session 2026-12-13

- Q: What can one paste contain? → A: Exactly one activity per paste, together with the blocks it needs; no lists of activities and no other content (titles, explanatory text). (Initially answered "a single activity or a list"; changed by the user to one activity per paste.)
- Q: How is formatted text written in the JSON? → A: Plain text only (line breaks kept); bold, italic, lists and links are added afterwards in the builder.
- Q: Who decides how the created blocks are arranged on the page? → A: Each activity kind has an automatic default arrangement; the document may optionally give explicit rows to override it.
- Q: Where on the page do the imported blocks go? → A: Always at the end of the page; no position choice in the dialog and no new "move whole activity" tool (moved afterwards with the existing builder tools if needed).
- Q: May the document contain text the activity doesn't link? → A: Only plain TEXT blocks placed by explicit rows, as the context of a sentence (e.g. "Yo" / "en Madrid" around a blank); nothing else. Groups exist only as classify categories.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Paste JSON and create a ready activity (Priority: P1)

In the page builder of a lesson page, the teacher opens **Importar actividad**, pastes a JSON document describing one activity (its kind, instruction, explanation, the items it needs and which answers are right, and optionally how those items are laid out in rows) and confirms. The page gets, appended at the end of its draft, the blocks the activity needs (buttons, plain-text blocks, text boxes, groups as categories), arranged in the kind's default arrangement or in the rows the document describes, plus the activity block itself, with every link, correct answer, accepted answer, pair, order, category or error mark already set. The result is exactly what the teacher could have built by hand, and is edited afterwards with the usual editors.

**Why this priority**: This is the whole value: turning minutes of clicking into one paste.

**Independent Test**: Paste a valid matching-activity JSON with 4 pairs into a regular lesson page, confirm, and verify the page now has 8 new blocks in the default matching arrangement plus a matching activity that pairs them correctly; open the activity editor and the preview and play it.

**Acceptance Scenarios**:

1. **Given** the page builder of a regular lesson page, **When** the teacher pastes a valid JSON for any of the eight activity kinds and confirms, **Then** the activity and its blocks are created at the end of the page, linked and configured as described, in the kind's default arrangement (FR-015).
2. **Given** a successful import, **When** the teacher looks at the activity card, **Then** it reports nothing missing (it is playable), and the preview lets her try it.
3. **Given** a successful import, **Then** the page shows **Cambios sin publicar** (or stays **Borrador**); learners see nothing until the teacher publishes the page.
4. **Given** the created blocks, **Then** each can be edited, moved, regrouped, unlinked or deleted with the existing builder tools exactly like hand-made ones.
5. **Given** the same JSON pasted twice, **Then** two independent copies are created (no merging, no duplicates detection).
6. **Given** a document that also gives explicit rows (e.g. a multi-blank sentence "Yo [casilla] en Madrid" as one row: text block, text box, text block), **When** the teacher imports it, **Then** the blocks are placed in exactly those rows instead of the default arrangement.
---

### User Story 2 - Clear rejection of bad JSON, nothing half-created (Priority: P1)

Claude's output is not always perfect. When the pasted text is not valid JSON, uses an unknown activity kind, breaks a rule (e.g. 5 answers for a question, a matching pair naming a missing item, a text longer than allowed, no correct answer), or would push the page over its block limit, the teacher sees a list of understandable problems — each saying **where** in the JSON it is and **what** is wrong — and nothing at all is created. She can fix the text in place (or ask Claude to fix it by pasting the messages back) and try again.

**Why this priority**: Without safe, explained rejection the importer would leave broken half-activities on production pages.

**Independent Test**: Paste a JSON with three different mistakes; verify all three are listed with their location and the page is unchanged; fix them in the same box and import successfully.

**Acceptance Scenarios**:

1. **Given** text that is not valid JSON, **When** the teacher tries to import, **Then** she is told it is not valid JSON (with the position when known) and nothing is created.
2. **Given** valid JSON that breaks one or more activity rules, **Then** every problem found is listed with its location in the document (e.g. "items[3].label: más de 40 caracteres") and nothing is created.
3. **Given** a document whose blocks would exceed the page's 100-block limit, **Then** the import is refused with that reason and nothing is created.
4. **Given** a theory lesson page, **Then** importing activities is not offered (activities are not allowed there).
5. **Given** any failure during creation, **Then** the page is left exactly as it was (all or nothing).
6. **Given** a refused import, **Then** the pasted text stays in the box so it can be corrected.

---

### User Story 3 - Preview before creating (Priority: P2)

After pasting, the teacher sees a summary of what will be created before confirming: the activity kind, instruction, the number of blocks and rows, and the content in readable form (e.g. the pairs of a matching activity, the correct order of a sort activity, which answer is right). She then confirms **Crear** or goes back to edit the text.

**Why this priority**: Catches content mistakes (wrong answer marked right) before they land on the page, but the import works without it.

**Independent Test**: Paste a valid question activity, check the summary shows the prompt, the four answers and which one is right, go back, change the right answer, and confirm the summary updates.

**Acceptance Scenarios**:

1. **Given** a valid document, **When** the teacher asks to review it, **Then** a readable summary of the activity and the blocks to be created is shown before anything is saved.
2. **Given** the summary, **When** the teacher cancels, **Then** nothing is created and the text is kept.

---

### User Story 4 - Instructions to give Claude (Priority: P2)

From the import dialog the teacher can copy a ready-made **instructions text for Claude**: a description of the JSON format, the rules and limits of every activity kind, and one example per kind. She pastes it into a conversation with Claude, adds what she wants ("una actividad de ordenar con los días de la semana"), and gets JSON that imports on the first try.

**Why this priority**: Makes the generated JSON reliable without the teacher knowing the format; without it the format must be explained by hand each time.

**Independent Test**: Copy the instructions, give them to Claude with a request for each activity kind, paste each result, and verify it imports without errors.

**Acceptance Scenarios**:

1. **Given** the import dialog, **When** the teacher uses **Copiar instrucciones para Claude**, **Then** the full format description with examples is copied to the clipboard.
2. **Given** the instructions, **Then** every example they contain imports successfully as-is.
3. **Given** a rule or limit of an activity kind, **Then** the instructions state the same value the importer enforces.

---

### Edge Cases

- Pasted text with surrounding prose or a Markdown code fence (as Claude often returns): the code fence is tolerated; other surrounding text is reported as invalid JSON.
- Unknown extra fields in the document: ignored, so slightly richer output from Claude still imports; missing required fields are errors.
- A document declaring an unsupported format version: refused with a message naming the supported version.
- Pictures and audio: the format has no way to upload files; items are text-based (buttons, plain-text blocks, text boxes). Pictures/audio can be added afterwards with the builder.
- Text that looks like formatting (`**bold**`, `<b>`, Markdown links): kept literally as plain text, never interpreted. Text blocks are created as plain paragraphs, with line breaks kept.
- A block the activity doesn't link is an error ("«x» no forma parte de la actividad"), unless it is a plain TEXT block placed by explicit rows (sentence context) or a category's title. Unlinked buttons and text boxes are always errors, and a GROUP that isn't a classify category is an error.
- Explicit rows that break the rules are listed as errors: a row of more than 6 blocks, a block missing from the rows or listed twice, or a row naming an unknown block. Explicit rows must place every block of the document exactly once, including the activity block. With no rows, the default arrangement applies in full; the two are never mixed.
- Default arrangements never reveal the answer key by position: the right-hand items of a matching activity and the items of a classify activity are placed in shuffled order. Sort items are already shuffled for learners.
- Duplicate or ambiguous answers allowed by the kind's own rules (e.g. identical labels in a sort activity) follow those rules; what makes an activity unplayable is an error at import time, so an import never creates an activity the card reports as incomplete.
- The page is being edited in another tab at the same time: the import is added after whatever is on the page at that moment; the builder shows the new blocks after it reloads the page content.
- A document holding more than one activity (a list, or several activity objects) is refused with "pega una sola actividad cada vez". Local block names must be unique within the document.
- Very large paste (e.g. megabytes of text): refused with a size message before any processing.
- The teacher has unsaved edits in an open block editor: the import is only available once there are no unsaved edits (same rule as other layout changes).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The page builder MUST offer an **Importar actividad** action on regular lesson pages, to the teacher (admin) only; it MUST NOT be offered on theory lesson pages.
- **FR-002**: The system MUST accept a pasted text document in a single, documented, versioned JSON format describing **exactly one activity** with the blocks it needs. A document holding several activities (e.g. a list) is refused, and the message says to paste one activity at a time. Blocks that the activity doesn't use are not part of the format, except plain-text blocks that the document's explicit rows place as sentence context (e.g. the words around a blank). Titles and explanatory paragraphs are added by hand.
- **FR-003**: The format MUST support all eight existing activity kinds — question with answer buttons, fill-in-the-answer, multi-blank, drag-and-drop with blocks, matching, sort, classify, find-the-errors — with every setting the hand-made activity has (instruction, explanation, correct answer, accepted answers, items, targets, pairs, correct order, categories, error marks and corrections).
- **FR-004**: The format MUST describe the blocks the activity needs (buttons with label and optional colour/size, text blocks with plain-text content, single-line text boxes with optional label, groups used only as classify categories) and optionally their arrangement in top-level rows, and the activity's links MUST refer to those blocks by local names given in the document.
- **FR-005**: The system MUST validate the whole document against the same rules and limits the builder enforces for each block and activity kind (lengths, counts, one-to-one pairs, playability, block types allowed in each role, row and group sizes, the 100-block page limit) and MUST additionally refuse any document that would create a non-playable activity.
- **FR-006**: When the document is invalid, the system MUST report every problem found, each with its location in the document and a plain-language reason in Spanish, and MUST create nothing.
- **FR-007**: A valid import MUST create all blocks and the activity in one all-or-nothing operation, always appended after the page's existing content (no choice of position), as part of the page's **draft** (marking the page as having unpublished changes); it MUST NOT publish anything.
- **FR-008**: Imported content MUST be stored exactly as if built by hand. Text-block content in the format is **plain text only**: line breaks are kept, nothing is interpreted as formatting, and the teacher adds bold, italic, lists or links afterwards in the builder. The created blocks and activity are editable, linkable and deletable with the existing tools; no trace of "imported" is required on them.
- **FR-009**: Before creating, the teacher MUST be able to see a readable summary of what will be created (kind, instruction, blocks and rows, and the answer key in readable form) and cancel.
- **FR-010**: The import dialog MUST provide a **Copiar instrucciones para Claude** action that copies a complete description of the format with rules, limits and one working example per activity kind; the limits stated MUST match those enforced.
- **FR-011**: The importer MUST tolerate a surrounding Markdown code fence and ignore unknown fields; it MUST refuse documents above a fixed size (well above any legitimate activity, e.g. 200 KB) before processing.
- **FR-012**: The pasted text MUST be kept in the dialog after a refused import so it can be corrected and retried.
- **FR-013**: The pasted content MUST be treated purely as data: it can only create the described blocks on the page the teacher is editing, never affect other pages, lessons, users or settings. References in the document are local names only; they can never point at existing blocks.
- **FR-014**: Pictures and audio clips MUST NOT be part of the format; they are added afterwards with the existing builder tools.
- **FR-015**: When the document gives no rows, the system MUST arrange the created blocks with a fixed default for each activity kind. The activity block (instruction and feedback) always comes first, and rows hold at most 6 blocks, wrapping onto further rows:
  - question: the answer buttons side by side in one row;
  - fill-in-the-answer: the text box in its own row;
  - multi-blank: each text box in its own row;
  - drag-and-drop with blocks: the draggable buttons side by side, then each target text box in its own row;
  - matching: the left items side by side, then the right items side by side in shuffled order;
  - sort: the items side by side;
  - classify: the category groups side by side in one row, then the items side by side in shuffled order;
  - find-the-errors: the items side by side in the document's order (e.g. the words of a sentence).
- **FR-016**: When the document gives explicit rows, the system MUST use them instead of the default. They MUST place every created block exactly once and stay within the page's row and group limits.

### Key Entities

- **Activity import document**: the pasted JSON — a format version and exactly one activity: its kind and its settings, the blocks to create (each with a local name, a type and its content), optional top-level rows, and the activity's references to blocks by local name. Never stored as such; only its result is.
- **Import result**: the new draft blocks and activity block on the page, indistinguishable from hand-built ones.
- **Validation problem**: a location in the document plus a reason, shown to the teacher.
- **Instructions for Claude**: a fixed, copyable text describing the format, rules, limits and examples, kept in step with the importer's rules.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Creating a 10-item matching, sort or classify activity takes the teacher under 2 minutes from pasting the JSON to seeing it in the preview (versus 10+ minutes by hand).
- **SC-002**: For each of the eight activity kinds, JSON generated by Claude from the copied instructions imports without errors on the first attempt in at least 9 of 10 tries.
- **SC-003**: 100% of refused imports leave the page unchanged, and every refusal names at least one specific location and reason.
- **SC-004**: An imported activity is indistinguishable for learners from a hand-built one with the same content (same appearance, behaviour and checks).
- **SC-005**: Every example in the copied instructions imports successfully.

## Assumptions

- Only the teacher/admin account uses the control panel; the site owner uses the same admin access. No new roles are needed.
- The import targets the page currently open in the page builder; creating new lessons or pages from JSON is out of scope.
- Generating the JSON happens outside the site (the teacher talks to Claude herself); the site does not call any AI service.
- The document is checked once on import; the format version starts at 1 and later changes to activity kinds bump it.
- Publishing, preview and learner behaviour are the existing ones; nothing changes for learners.
