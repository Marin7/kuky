# Feature Specification: Interactive Flip Cards on Lesson Pages

**Feature Branch**: `080-interactive-reveal-items`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Create the concept of interactive items in the Lesson's pages. These items have to be clicked in order to be able to advance to the next page. For example, clicking an icon which then reveals something. This is particularly useful for initial slides which are more like a theory."

## Overview

Theory pages today are read-only: text and images that a learner can scroll past without engaging. Every other way to make a page interactive (activities) asks a question with a right and a wrong answer, which does not fit a page whose purpose is simply to present new material.

This feature adds a new kind of content block, the **interactive card** ("tarjeta interactiva"): a card whose **front** shows a built-in icon or a picture (plus an optional short label) and whose **back** holds either a short plain text or a picture chosen by the teacher. When the learner clicks the card, it **flips (turns around)** to show the back. There is nothing to get right or wrong — the click is the interaction. Every interactive card on a page must have been turned at least once before a signed-in learner can press **Continuar**, so learners actually open each piece of the theory instead of skipping it.

Typical use: the first page of a lesson shows three cards side by side — a picture of a cat, a dog and a bird — and the learner turns each one to discover the Spanish word ("el gato", "el perro", "el pájaro"); or three icon cards "¿Qué es?", "¿Cuándo se usa?", "Ejemplo" whose backs give a one-line answer.

## Clarifications

### Session 2026-12-07

- Q: What does a click reveal? → A: Content owned by the card itself (written by the teacher in the card), not other blocks of the page.
- Q: How does the content appear? → A: The card flips / turns around in place; the back of the card shows the content.
- Q: Must every card be turned before Continuar is enabled? → A: Yes, always — there is no per-card "optional" setting.
- Q: Can the back of a card show an image from the lesson image library? → A: The back holds either a picture or text, never both.
- Q: What does the front of a card show? → A: The teacher chooses either a built-in icon or a picture from the image library, plus an optional label.
- Q: How long may the back text be? → A: Up to 120 characters (flash-card style).
- Q: Which formatting may the back text use? → A: None — plain text only.
- Q: How big is a card on the page? → A: The teacher picks a size — small, medium or large — and both sides share that size.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner discovers theory by turning cards (Priority: P1)

A signed-in learner opens a lesson page that contains three interactive cards. Each card shows its front (an icon or a picture, and maybe a short label). **Continuar** is disabled, with the reason shown beside it (cards still to be turned). The learner clicks the first card: it turns around and shows its back (a short text or a picture). After turning all three, **Continuar** becomes available and the learner moves on, the page being recorded as completed as today.

**Why this priority**: This is the whole point of the request — interactive items that must be clicked before advancing. Without it, nothing else in this feature has value.

**Independent Test**: Publish a page containing two cards; open it as a signed-in learner, confirm Continuar is disabled, turn one card (still disabled), turn the second (enabled), press Continuar and confirm the page is marked completed.

**Acceptance Scenarios**:

1. **Given** a published page with interactive cards, **When** a signed-in learner opens it, **Then** every card shows its front (icon or picture, optional label) and its back is not visible.
2. **Given** a card showing its front, **When** the learner clicks or activates it with the keyboard (Enter or Space), **Then** the card turns around in place and shows its back (text or picture).
3. **Given** a page with N interactive cards, **When** fewer than N have been turned during this visit, **Then** Continuar is disabled and the blocked reason says that cards still need to be turned.
4. **Given** a page where every card has been turned at least once, **When** all other activities of the page are also completed, **Then** Continuar is enabled.
5. **Given** a card that has been turned, **When** the learner clicks it again, **Then** it turns back to its front, and the page still counts that card as turned.
6. **Given** a page the learner already completed earlier, **When** they open it again, **Then** every card starts on its front and Continuar is gated again (consistent with activities today); the completion recorded earlier is not lost.
7. **Given** a theory lesson (single scrollable page), **When** it contains interactive cards, **Then** they behave the same way and gate the lesson's Continuar.

---

### User Story 2 - Teacher adds and edits interactive cards in the page builder (Priority: P1)

Paula opens a page in the page builder and chooses **Añadir tarjeta interactiva**. A new card is added and its editor opens. For the front she chooses either an icon from a fixed set or a picture from the image library, and optionally types a short label. For the back she chooses either a short plain text (up to 120 characters) or a picture from the image library. She picks a colour and a size (small, medium, large). A live preview lets her click the card to see it turn. She can place the card like any other block — side by side with others in a row, or inside a group — and the card follows the draft/publish rules: learners see it only after she publishes the page.

**Why this priority**: Learners can only see cards that the teacher can create; this story is required for story 1 to be usable, and is equally P1.

**Independent Test**: In the builder, add a card with an icon front and a text back, and another with a picture front and a picture back; save; reopen the builder and confirm all values were kept; arrange them side by side; publish and verify the public page shows them and they turn.

**Acceptance Scenarios**:

1. **Given** a page open in the builder (regular or theory lesson), **When** the teacher chooses **Añadir tarjeta interactiva**, **Then** a new card is appended with a default icon front, empty label, empty text back, default colour and medium size, and its editor opens.
2. **Given** the card editor, **When** the teacher saves a card whose back is empty (text back with no text, or picture back with no picture chosen), or whose front is set to a picture with none chosen, **Then** the save is refused with a clear message (a newly created card may stay empty until first edited, but it is not shown to visitors while its back is empty).
3. **Given** the card editor, **When** the teacher switches the back from text to picture (or the front from icon to picture, or back), **Then** only the chosen kind is kept on save — a side never holds both.
4. **Given** the card editor, **When** the teacher changes any setting, **Then** the live preview reflects it and clicking the preview turns the card.
5. **Given** cards on a page, **When** the teacher moves them (drag-and-drop or move buttons), **Then** they can sit up to 3 per row at top level and inside groups (up to 2 per row in a group), like other non-activity blocks.
6. **Given** a published page, **When** the teacher adds, edits or deletes a card, **Then** visitors keep seeing the published version until the teacher presses **Publicar** (existing draft/publish behaviour).
7. **Given** a picture used on a card (front or back, draft or published), **When** the teacher tries to delete it from the image library, **Then** the deletion is refused and the message names where it is used, as for picture blocks today; **When** the teacher replaces the picture's file, **Then** cards using it show the new file.
8. **Given** the teacher deletes a card, **Then** only that card is removed; the library pictures it used stay in the library.

---

### User Story 3 - Signed-out visitors and previews (Priority: P3)

Signed-out visitors can turn cards too, but nothing is gated for them (their page navigation stays as today). The teacher's **Vista previa** of a draft shows the cards and lets them be turned, without recording anything.

**Why this priority**: Secondary audiences; the feature is already valuable without polishing these paths, but they must not break.

**Independent Test**: Open a page with cards signed out — cards turn, previous/next navigation works without turning them. Open **Vista previa** of a draft with cards — cards turn, nothing recorded.

**Acceptance Scenarios**:

1. **Given** a signed-out visitor on a page with cards, **When** they navigate to the next page without turning the cards, **Then** navigation works as today.
2. **Given** a teacher in **Vista previa**, **When** they turn the cards, **Then** the cards turn and no progress is recorded.

---

### Edge Cases

- **A card whose back is empty** (fresh draft never edited): not shown to visitors and does not gate Continuar; the builder marks it as incomplete.
- **Reload, back/forward or changing page**: the turned/not-turned state is per visit; every return to the page starts with all cards on their front.
- **Card inside a group**: it is shown and gates Continuar exactly like a top-level card.
- **Page with cards and activities**: Continuar requires every card turned **and** every activity completed. The blocked reason names what is still missing: cards, activities, or both.
- **Pictures larger or of a different shape than the card**: the picture is shown whole, scaled down to fit inside the card (never cropped, never stretched).
- **Front label on a picture front**: the label is shown together with the picture and both fit inside the card.
- **Back text that does not fit comfortably in a small card**: the text wraps and stays fully readable; the 120-character limit keeps this within the card.
- **A picture in use by a card**: cannot be deleted from the library (by either the draft or the published version of the page), like picture blocks.
- **Reduced-motion preference**: the card switches sides without the turning animation; behaviour is otherwise identical.
- **Screen readers**: the card is announced as a button with its label (or the front picture's description, or a generic "Tarjeta interactiva" name) and whether it is showing its back; the back's text or picture description becomes readable once turned.
- **Block limit**: each card counts as one block towards the page's 100-block limit.
- **Phones**: rows of cards stack into one column like any other row; a card never becomes wider than the screen.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Lesson pages MUST support a new content block, the interactive card, with:
  - a **front** that is **either** one icon from a fixed set **or** one picture from the lesson image library, plus an optional plain-text label of at most 60 characters;
  - a **back** that is **either** a plain-text message of 1–120 characters (no formatting, no links) **or** one picture from the lesson image library — never both;
  - a **colour** from the same palette as page buttons, and a **size** of small, medium or large shared by both sides.
- **FR-002**: The fixed icon set MUST contain at least 8 general-purpose icons suitable for theory (e.g. information, lightbulb, question, book, star, eye, speech bubble, magnifying glass); unknown icons, colours or sizes MUST fall back to defaults when displayed.
- **FR-003**: Each picture used on a card (front or back) MUST have an optional plain-text description of at most 200 characters for screen readers (empty = decorative), as for picture blocks.
- **FR-004**: Teachers MUST be able to add, edit, move and delete interactive cards in the page builder, on both regular and theory lessons, at the top level of a page and inside groups, using the same arrangement rules (rows of up to 3 at top level, up to 2 inside a group) and block limit as existing blocks.
- **FR-005**: A newly created card MAY have an empty back; every teacher edit MUST produce a complete card (as defined by FR-001), otherwise the save is refused with a clear message.
- **FR-006**: Pictures used by cards MUST be protected like picture blocks: a library picture used by any card in a page's draft or published version cannot be deleted (the refusal names where it is used), replacing its file updates every card using it, and deleting a card never deletes the picture.
- **FR-007**: The builder MUST offer a live, clickable preview of the card while it is being edited, and MUST mark cards with an empty back as incomplete.
- **FR-008**: Visitors MUST see each card on its front first; clicking it (or Enter/Space when focused) MUST turn it around in place to show the back, and doing so again MUST turn it back to the front.
- **FR-009**: For signed-in learners, **Continuar** MUST stay disabled until every interactive card shown on the page has been turned at least once during the current visit (in addition to the existing activity requirements), with a visible reason while cards remain.
- **FR-010**: Turning a card back to its front MUST NOT make the page require that card again during the same visit.
- **FR-011**: Turned state MUST NOT be stored: it lives only for the current visit to the page and resets on reload or when the learner returns to the page.
- **FR-012**: Cards with an empty back MUST NOT be shown to visitors and MUST NOT gate Continuar.
- **FR-013**: Interactive cards MUST follow the existing draft/publish rules: visitors see only the published version of a card; edits stay in the draft until the page is published; **Vista previa** shows the draft cards and lets them be turned without recording anything. Incomplete cards are hidden in the preview too, exactly as students would see it.
- **FR-014**: Signed-out visitors MUST be able to turn cards, and their page navigation MUST NOT be gated by cards.
- **FR-015**: The turning MUST be animated as a flip, except for users who ask for reduced motion, who get an immediate switch with identical behaviour.
- **FR-016**: The card MUST be keyboard-operable and announced to assistive technologies as a control that reveals content, stating whether it currently shows its back.
- **FR-017**: Both sides of a card MUST have the same size, set by the card's size setting; pictures MUST be shown whole (scaled to fit, never cropped or stretched) and text MUST wrap so neither side's content is cut off; a card MUST never be wider than its place in the row or the screen.

### Key Entities

- **Interactive card**: a lesson page content block with a position in the page's rows (or inside a group like other blocks), a front (icon *or* library picture, optional label), a back (plain text *or* library picture), a colour and a size. Exists in the page's draft and, once published, in its published version, like every other block.
- **Library picture** (existing): the shared lesson image library; a card refers to up to two pictures (front and back), each with its own optional description, and those references keep the picture from being deleted.
- **Turned state** (not stored): for one visit to one page, which cards the learner has turned at least once; used only to gate Continuar.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can add a fully configured interactive card (front, back, colour, size) to a page in under 1 minute.
- **SC-002**: On a page with cards, 100% of signed-in learners who press Continuar have turned every card on that page at least once during that visit.
- **SC-003**: A learner turns a card with a single click or key press and sees its back in under half a second.
- **SC-004**: Pages that contain no interactive cards behave exactly as before (no change in layout, navigation or gating).
- **SC-005**: A row of three cards of the same size looks even (equal card sizes) on a laptop screen, and every card's content is fully visible on a phone-sized screen.

## Assumptions

- "Interactive items" are delivered as this one block type, the flip card; other interactive item types (hotspots on an image, audio play buttons, pop-ups) are out of scope and could be added later as more block types.
- A side holds one thing: the back is text *or* a picture, the front is an icon *or* a picture (with an optional label). Formatted text, links or text-plus-picture on the back are out of scope.
- Cards are not answers or activities: there is no right/wrong, no server check and nothing is recorded per card; only the existing page completion (via Continuar) is stored.
- The card content is not secret: it can be part of the page data sent to the browser before the card is turned.
- The gating applies wherever Continuar exists today (signed-in learners, regular and theory lessons); the existing rule that every visit starts fresh and is gated again applies to cards too.
- Theory lessons, which today accept only text, images and groups, will also accept interactive cards — they are the main use case.
- Colours reuse the existing page-button palette and sizes mirror the button sizes (small, medium, large) so the look stays consistent with the rest of the page builder.
- Pictures come from the existing shared lesson image library, picked with the existing image picker; no new upload path.
