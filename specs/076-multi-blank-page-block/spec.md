# Feature Specification: Multi-Blank Activity Block

**Feature Branch**: `076-multi-blank-page-block`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Map activity of type MULTI_BLANK to the new page builder in lessons"

## Background

Homework already has a "fill in the blanks" question (MULTI_BLANK): the teacher writes a passage with `___` markers, gives each blank one or more accepted answers, and the student types into an inline box at each blank. Lesson pages (built with the page builder) have no equivalent: the existing fill-in-the-answer activity (spec 070/076) checks one typed answer against one linked text box. This feature brings the multi-blank passage to the page builder as a new activity block, so a teacher can put a passage with several inline blanks directly on a lesson page and let visitors check it. The homework question is unchanged.

> **Revision 2026-12-06 (supersedes the passage-with-`___` wording below)**: following the other activities, the multi-blank block no longer owns a passage. Its blanks are **existing text-box blocks of the page**, linked to it in order (anywhere in the layout; the teacher builds the sentence with text blocks and text boxes in rows). Each linked box has its own accepted answers (1–10 of ≤ 100 characters), up to 10 boxes per block, optional instruction (≤ 300) and explanation (≤ 300). Visitors type in those boxes and press **Comprobar** (enabled behavior: every box must be filled); per-box and overall feedback; nothing stored. A block with no existing linked box is hidden. See [data-model.md](data-model.md) and [contracts/api.md](contracts/api.md) for the current shape; passage-specific details below (gap markers, passage length, gap counts) are obsolete.

## Clarifications

### Session 2026-12-06

- Q: Maximum gaps per block? → A: 10 (homework has no gap cap; this feature sets one).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds a multi-blank passage to a lesson page (Priority: P1)

A teacher opens the page builder and adds a "multi-blank" activity. She writes a passage, marks each gap with `___`, and for every gap lists the accepted answers (1–several, e.g. "es" and "está"). She may add an optional explanation shown after a correct check. The block sits in the page's ordered, row-arranged stack like other blocks and can be moved, edited and deleted.

**Why this priority**: Without authoring there is nothing for visitors to do.

**Independent Test**: In the builder add the block, write "Yo ___ de Madrid y tú ___ de Bucarest.", give both gaps accepted answers, save, reload the builder and verify passage and answers persisted and a try-it preview works.

**Acceptance Scenarios**:

1. **Given** the builder, **When** the teacher adds a multi-blank activity, **Then** an empty draft block is created and its editor opens.
2. **Given** a passage with N `___` markers, **When** the editor shows it, **Then** it offers one accepted-answers list per gap, in passage order, updating live as markers are added or removed.
3. **Given** a gap, **When** the teacher adds answers, **Then** duplicates (ignoring case and extra spaces) are merged silently and the per-gap limit used by homework applies.
4. **Given** a passage with no gap, or a gap with no accepted answer, **When** the teacher saves, **Then** save is refused with a clear message (a freshly created empty draft is the only exception).
5. **Given** the block, **When** the teacher moves it by drag and drop or move buttons, **Then** it behaves like other top-level blocks (rows of up to 3); it cannot go inside a group.
6. **Given** a theory lesson page, **When** the teacher opens the builder, **Then** the add button is hidden, as for other activities.

---

### User Story 2 - Visitor fills in the blanks and checks (Priority: P1)

A visitor reads the passage with an inline text box at each gap, types answers and presses **Comprobar**. Each gap is marked right or wrong individually, and an overall result is shown; the explanation appears only when everything is right. Wrong gaps can be corrected and re-checked without limit. Nothing is stored; a reload resets the block.

**Why this priority**: The visitor experience is the value delivered to students.

**Independent Test**: Open the public lesson, leave one gap empty, fill one wrong and one right, check, fix, check again, verify feedback, then reload and verify reset.

**Acceptance Scenarios**:

1. **Given** a playable block, **When** the visitor opens the lesson, **Then** the passage shows one input per gap, in order, inline with the text.
2. **Given** typed answers, **When** the visitor presses **Comprobar**, **Then** each gap is marked right or wrong, using the matching rule of homework fill-in-the-blanks (trim, case-insensitive, accents count) plus collapsing repeated inner spaces, as in the fill-in-the-answer activity.
3. **Given** every gap right, **When** checked, **Then** the block shows positive feedback, the explanation if non-empty, and locks the inputs.
4. **Given** some gap wrong or empty, **When** checked, **Then** wrong gaps are flagged, right gaps stay marked, and the visitor can edit and retry without limit.
5. **Given** the public lesson data inspected by a non-teacher, **When** viewed, **Then** it never contains accepted answers or the explanation; answers are only revealed through checking.
6. **Given** a block with no gap or a gap lacking an accepted answer (non-playable), **When** a visitor opens the lesson, **Then** the block is left out.
7. **Given** a keyboard or screen-reader user, **When** they tab through the passage, **Then** each input has an accessible name such as "Hueco 2 de 3" and Enter checks.

---

### User Story 3 - Teacher previews the activity in the builder (Priority: P2)

On the block's card the teacher can try the activity exactly as visitors will, without leaving the builder, and sees what is missing (e.g. "el hueco 2 no tiene respuesta").

**Why this priority**: Catches authoring mistakes early, but the feature works without it.

**Independent Test**: In the builder fill in the preview with right and wrong answers and compare to expected feedback.

**Acceptance Scenarios**:

1. **Given** a configured block, **When** the teacher types in the preview and checks, **Then** feedback matches what visitors would see.
2. **Given** an incomplete block, **When** the card renders, **Then** it lists what is missing.

---

### Edge Cases

- Markers: a gap is exactly three underscores not adjacent to another underscore (same rule as homework); `____` or `__` are plain text.
- Passage with more than 10 gaps → refused with a clear error.
- Visitor submits very long text in a gap → counted as wrong, never an error.
- Editing the passage so the gap count changes: answers stay aligned by position; surplus answer lists are dropped, new gaps start empty and must be filled before saving.
- Page already at the block limit → creating the block is refused with the existing "page full" error.
- Deleting the block removes it only; no other blocks are affected (it links nothing).
- Passage text is plain text (no formatting, links or HTML); it is always rendered as text.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The page builder MUST offer an **add multi-blank activity** action at the top level of a lesson page (never inside a group, never on theory lessons), creating an empty draft and opening its editor.
- **FR-002**: The block MUST store a passage, one accepted-answer list per gap, and an optional explanation (≤ 300 characters), and be teacher-editable, movable, arrangeable in rows like other blocks, and deletable.
- **FR-003**: Gaps MUST be recognised with the same `___` rule, and per-gap answer limits (up to 10 accepted answers) and normalisation MUST be the same as the homework multi-blank question.
- **FR-004**: The passage MUST be 1–1,000 characters of plain text with 1–10 gaps; every gap MUST have ≥ 1 accepted answer on any teacher save (a freshly created draft is exempt).
- **FR-005**: The public lesson MUST render a playable block as the passage with an inline input per gap and a **Comprobar** button, in the activity block's place in the layout.
- **FR-006**: Checking MUST be performed server-side and return a per-gap right/wrong result and an overall result; the explanation MUST be returned only when all gaps are right.
- **FR-007**: Accepted answers and the explanation MUST NOT appear in any public lesson data; accepted answers MUST NOT be revealed except through teacher-only views.
- **FR-008**: A block is playable only with ≥ 1 gap and every gap having ≥ 1 accepted answer; non-playable blocks MUST be omitted from the public lesson.
- **FR-009**: Matching MUST ignore leading/trailing and repeated whitespace and letter case, and MUST treat accents and punctuation as significant.
- **FR-010**: Nothing a visitor types or checks MUST be stored; reloading resets the block; retries are unlimited; a fully right check locks the inputs.
- **FR-011**: The builder MUST show a card summary (gap count, what is missing) and a try-it preview that behaves like the public block.
- **FR-012**: The block MUST count toward the page's existing block limit and follow existing teacher-only access rules for creation, editing and deletion; checking is open to everyone, including signed-out visitors.
- **FR-013**: User-facing text MUST be provided in the languages the site already supports.
- **FR-014**: The existing homework multi-blank question and the existing fill-in-the-answer activity MUST remain unchanged.

### Key Entities

- **Multi-blank block**: a top-level lesson page block with a passage, an ordered list of gaps (each with one or more accepted answers) and an optional explanation.
- **Gap**: one `___` position in the passage; right when the typed text matches any of its accepted answers.
- **Check result**: per-gap right/wrong, overall right/wrong, and the explanation only when overall right.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a multi-blank passage with 3 gaps and accepted answers to a lesson page in under 3 minutes.
- **SC-002**: A visitor can fill in and check a 5-gap passage in a single step, and sees which gaps are wrong immediately after pressing **Comprobar**.
- **SC-003**: In 100% of public lesson views, accepted answers and explanations are absent from the delivered content until a correct check.
- **SC-004**: For a test set of typed answers, results match the stated matching rule in 100% of cases (case, whitespace, accents).
- **SC-005**: Existing lesson pages without the new block, homework multi-blank questions and other activities look and behave exactly as before.

## Assumptions

- Visitors are anyone, signed in or not, as for other lesson activities; no grading, scores or progress are stored.
- The per-gap accepted-answer limit is the one already used by homework multi-blank; the 10-gap cap is new to this block.
- Passage is plain text; rich text in passages is out of scope.
- Teachers cannot convert an existing homework question into a block; blocks are authored in the page builder.
- Partial-credit scores are not shown; only per-gap and overall right/wrong.
- Visitors have no "show answer" option for this block.
