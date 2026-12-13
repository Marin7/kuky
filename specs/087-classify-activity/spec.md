# Feature Specification: Classify Activity Block

**Feature Branch**: `087-classify-activity`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Create activity of type "Classify" where the student has to drag and drop certain items into 2 or more categories"

## Background

Lesson pages built with the page builder already offer a question with answer buttons, fill-in-the-answer, multi-blank, drag-and-drop with blocks, matching and sort. None of them asks the learner to **group** things — e.g. sort nouns into *masculino* / *femenino*, verbs into *-ar* / *-er* / *-ir*, or pictures of food into *fruta* / *verdura* / *bebida*. This feature adds a dedicated **Classify** activity: a set of items that the learner drags into two or more categories, then checks. Like the other lesson activities it **links existing blocks of the page**: the items are button, text and image blocks, and the categories are **groups** (the framed containers the teacher already uses), so a category can carry its own heading, picture or audio and sit anywhere on the page. Items the learner drops into a category appear inside that group's frame.

## Clarifications

### Session 2026-12-13

- Q: Where do the categories come from? → A: Categories are existing groups of the page linked to the activity; items dropped into a category sit inside that group's frame. (Replaces an earlier answer that had categories as names owned by the activity.)
- Q: How many items can one classify activity have? → A: Up to 10, the same as the other activities.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher builds a classify activity (Priority: P1)

The teacher prepares the page with the tools she already knows: one **group** per category (e.g. a group whose first block is the text "Masculino", another starting with "Femenino"; a group may hold a heading, a picture or a button with audio, or be left empty), and the items as ordinary button, text or image blocks placed **outside** those groups (e.g. a row of word buttons, or a separate group of pictures used as a pool). She adds a classify activity, sets an optional instruction ("Clasifica las palabras según su género"), links 2–6 groups as its categories, links the item blocks and chooses the right category for each item. She may add an explanation shown after a correct answer.

**Why this priority**: Without authoring there is nothing for learners to do.

**Independent Test**: On a page, create two groups headed "Masculino" and "Femenino" and 6 word buttons outside them; add a classify activity, link the two groups as categories, link the buttons, assign each one a category, save, reload the builder and verify the categories, links, assignments, instruction and explanation persisted.

**Acceptance Scenarios**:

1. **Given** the page builder of a regular lesson page, **When** the teacher chooses **add classify activity**, **Then** an empty draft activity is created at the top level of the page and its editor opens.
2. **Given** groups of the page not linked to any activity, **When** the teacher links them as categories and orders them, **Then** they are saved with the activity and each linked group shows a badge naming its activity and its category number; a group already used by another activity cannot be picked.
3. **Given** button, text and image blocks of the page not linked to any activity, **When** the teacher links them as items (mixing types is allowed) and picks a category for each, **Then** each linked block shows a badge naming its activity and its category; a block already linked to another activity cannot be picked.
4. **Given** an activity with fewer than 2 categories, fewer than 2 items, an item without a category, a category with no item, or an item placed inside one of the activity's own category groups, **When** the teacher looks at its card, **Then** it says what is missing or wrong and the activity is not shown to learners.
5. **Given** a category group is deleted or ungrouped, or unlinked from the activity, **Then** the items assigned to it are left without a category (and the card says so) rather than being unlinked.
6. **Given** a linked item block is deleted (or the group holding it), **When** the builder reloads, **Then** it disappears from the activity; deleting the activity never deletes the linked groups or blocks.
7. **Given** a theory lesson page or a group, **Then** the classify activity cannot be added there.

---

### User Story 2 - Learner classifies the items and checks (Priority: P1)

A learner (signed in or not) opens the lesson page. The category groups appear where the teacher placed them, with their own content (heading, picture…) and room to drop items, even when they have no content of their own. The linked items appear where the teacher placed them, marked as draggable. The learner drags each item into a category group (or uses the keyboard/tap alternative); the item then appears inside that group's frame and its original place keeps a faded outline so the page does not jump. They can move an item to another category or back to its original place, and press **Comprobar** once every item is placed. They see whether everything is right and which items are in the wrong category; they can move items and retry as many times as they like. A fully correct check locks the activity and shows the explanation (if any). After 3 wrong checks a **Mostrar respuesta** button puts every item in its right category.

**Why this priority**: This is the value delivered to students.

**Independent Test**: Open the public lesson, place items with one in the wrong group, check, see that item marked wrong, move it, check again, then reload and confirm everything starts unplaced again.

**Acceptance Scenarios**:

1. **Given** a playable classify activity, **When** the page opens, **Then** the activity shows its instruction, every category group is shown in its place as a drop area (with its own content, if any), and every linked item is in its own place on the page, unplaced.
2. **Given** an unplaced item, **When** the learner drags it onto a category group, **Then** it appears inside that group's frame, after the group's own content, and its original place shows a faded outline; dropping anywhere else changes nothing.
3. **Given** a placed item, **When** the learner drags it to another category group, **Then** it moves there; **When** they drag it back to its original place or activate it inside the group, **Then** it returns to its original place, unplaced.
4. **Given** a keyboard or touch-only learner, **When** they select an item and then a category group, **Then** the item is placed in that group; selecting the same item again cancels; screen readers announce the item, the category it was placed in and how many items each category holds.
5. **Given** not every item is placed, **Then** **Comprobar** is disabled.
6. **Given** a wrong classification, **When** the learner checks, **Then** they are told it is not correct, each item in the right group is marked right and every other item is marked wrong, and they can keep moving items.
7. **Given** a fully correct classification, **When** the learner checks, **Then** positive feedback and the explanation (if any) appear and the items lock.
8. **Given** three wrong checks during the current visit, **Then** **Mostrar respuesta** appears; using it places every item in its correct group, shows the explanation (if any) and locks the activity.
9. **Given** public lesson data inspected by a non-teacher, **Then** the item-to-category assignments and the explanation cannot be read from it until a correct check or a reveal.
10. **Given** a reload or a new visit, **Then** the activity starts with every item unplaced; nothing is stored.

---

### User Story 3 - Classify activity counts toward page completion (Priority: P2)

For a signed-in learner, a page with a classify activity behaves like pages with other activities: the bottom button first reads **Comprobar** and checks the classify activity together with the page's other check-step activities, and **Continuar** is enabled only when it is correct or revealed.

**Why this priority**: Keeps course progress consistent with the other activities; the activity is usable without it.

**Independent Test**: Signed in, open a page with a classify activity and verify Continuar stays disabled until the classification is correct or revealed.

**Acceptance Scenarios**:

1. **Given** a signed-in learner on a page with an unfinished classify activity, **Then** **Continuar** is disabled with the usual reason.
2. **Given** the bottom **Comprobar** for signed-in learners, **When** pressed, **Then** the classify activity is checked together with the page's other check-step activities (it is enabled only when every item of every such activity is placed), and the activity's own Comprobar is hidden, as for the other activities.
3. **Given** a signed-out visitor, the teacher preview or the builder, **Then** the classify activity keeps its own **Comprobar** button.

---

### User Story 4 - Teacher tries the activity before publishing (Priority: P3)

The activity card in the builder lists each category (by its group's heading, or "Categoría N") with its assigned items and what is missing, plus a try-it preview; the page preview (Vista previa) shows the page exactly as learners will.

**Why this priority**: Quality-of-life for authoring; the activity works without it.

**Independent Test**: Try a wrong and a right classification in the builder's try-it preview and in Vista previa.

**Acceptance Scenarios**:

1. **Given** a configured activity, **When** the teacher tries it in the builder or Vista previa, **Then** feedback matches what learners see.
2. **Given** an unpublished change to the activity, **Then** learners keep seeing the published version until the page is published.

---

### Edge Cases

- A category group is **named** for learners and screen readers by the plain text of its first text or button block; a group without one is called "Categoría N" (N = its position in the activity's category list).
- A category group may be empty in the page layout: unlike ordinary empty groups (which visitors do not see), a category group of a playable activity is always shown, as an empty frame ready to receive items.
- An item block that sits **inside** one of the activity's own category groups would start out already classified, so the activity is not playable until it is moved out (the card says so). Items may sit inside other, non-category groups (e.g. a pool group of pictures).
- A category group may hold blocks linked to other activities; they behave as usual.
- Dropped items are shown inside the group frame only for the learner, during the visit — the page's real layout and the group's 10-block limit are not affected, so a category can receive all of the activity's items.
- Two linked items with identical content (two buttons with the same label, two text blocks with the same text, two image blocks with the same picture and alt text) are interchangeable when they belong to the same category. If the teacher assigns identical items to **different** categories, the card warns that learners cannot tell them apart and the activity is not playable until that is fixed.
- Every item belongs to exactly one category; there are no distractor items.
- More than 6 categories or more than 10 items → refused with the existing "activity full" error.
- A linked category is not a group of the same page, a linked item is not a button, text or image block of the same page, or either is already linked to another activity of any kind → refused when saving.
- A non-playable activity is left out for learners; its groups and blocks stay ordinary groups and blocks in their places (an empty group stays invisible, as today).
- Items dropped into a group are shown after the group's own content, side by side and wrapping onto new lines as needed (one under another on phones), each keeping its own appearance in a compact size, with pictures shrunk like any image in a group.
- A linked text block keeps its formatting when placed; links inside it do not navigate while it is a classify item.
- A linked image block with empty alt text is announced with a generic name ("Imagen N").
- A linked button that carries an audio clip keeps playing it when activated, as in matching and sort; audio inside a category group plays as usual.
- On slide pages, the groups and placed items stay within the slide like any other block, and dragged items are shown at the right size over the scaled slide.
- The page is already at its block limit → creation refused with the existing error.
- The activity is removed from the published page while a learner has it open → checking tells them the activity has changed, as for other activities.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The builder MUST offer **add classify activity** at the top level of regular lesson pages only (not inside groups, not on theory lessons), creating an empty draft and opening its editor.
- **FR-002**: A classify activity MUST store an optional instruction (≤ 300 characters), an optional explanation (≤ 300 characters), 0–6 linked **category groups** in order (each an existing group of the same page) and 0–10 linked items, each an existing button, text or image block of the same page (top level or inside a group; types may be mixed) with the category group it belongs to (or none, while the teacher is still authoring). The activity owns no category names or item content.
- **FR-003**: Saving MUST refuse (422) category ids that are not groups of the same page, item ids that are not button, text or image blocks of the same page, ids already linked to another activity of any kind, the same id twice, or an assignment to a group that is not one of the activity's categories; more than 6 categories or 10 items → the existing "activity full" error (409). Links and assignments are edited with the existing block update, like the other activities.
- **FR-004**: Deleting or ungrouping a category group, or unlinking it, MUST leave its items linked but unassigned; deleting a linked item block (or the group holding it) MUST remove it from the activity; deleting the activity MUST NOT delete the linked groups or blocks; moving or rearranging blocks MUST NOT change the links or assignments.
- **FR-005**: An activity is **playable** only when it has at least 2 existing category groups, at least 2 existing items, every existing item assigned to an existing category, every category holding at least one existing item, no item sitting inside one of the activity's own category groups, and no two interchangeable items assigned to different categories. Non-playable activities MUST be left out of the public lesson (their groups and blocks stay ordinary) and cannot be checked or revealed.
- **FR-006**: Learners MUST see the activity's instruction, each category group of a *playable* activity in its place as a drop area (shown even when it has no content of its own) and the linked items in their places, draggable; the rest of the page is unchanged.
- **FR-007**: Learners MUST be able to place an item in a category group, move it to another, and return it to its original place — by dragging and by a keyboard/tap alternative (select an item, then a group). A placed item MUST appear inside the group's frame after the group's own content, and its original place MUST keep a faded outline. The item, its category and each category's count MUST be announced to assistive technology (categories named by their first text/button block or "Categoría N"; image items by their alt text, or "Imagen N" if decorative).
- **FR-008**: The public lesson data MUST NOT reveal which item belongs to which category or the explanation to non-teachers; only the instruction, which groups are categories, and the linked blocks themselves are public, and the order of categories and items must not hint at the answer.
- **FR-009**: Checking MUST be done by the server, open to everyone, accept a classification only when every existing item is placed in exactly one of the activity's existing categories, and return overall right/wrong plus right/wrong per item, and the explanation only when everything is right; interchangeable items in the same category are equivalent. Nothing is stored; retries are unlimited; a correct check locks the activity.
- **FR-010**: After 3 wrong checks in the current visit, the page MUST offer **Mostrar respuesta**; a server-side reveal open to everyone returns the correct category of every item and the explanation (if any); the page places every item accordingly and locks the activity. The 3-try gate is page behaviour only.
- **FR-011**: For signed-in learners the classify activity MUST be a required activity for **Continuar** and take part in the page-level **Comprobar**, exactly like the other check-step activities; signed-out visitors, the teacher preview and the builder keep the activity's own Comprobar.
- **FR-012**: The activity MUST follow the existing page rules: teacher-only create/edit/delete, page block limit (the activity, each group and each linked block count separately), row arrangement at top level, draft/publish (learners see only the published version), and slide pages. Placing items never changes the page's stored layout or a group's block limit.
- **FR-013**: The builder MUST show a card listing each category with its assigned items and what is missing (including the interchangeable-items and item-inside-a-category warnings), badges on linked groups and items, and a try-it preview that checks, reveals and gives feedback exactly like the public activity; Vista previa MUST show it as learners will.
- **FR-014**: All user-facing text MUST exist in every language the site supports.
- **FR-015**: Existing activities, block types, groups, homework and pages MUST remain unchanged; in particular, groups not linked as categories keep today's behaviour (an empty group stays invisible to visitors).

### Key Entities

- **Classify activity**: a top-level lesson page block with an instruction, an explanation, an ordered list of linked category groups and a list of linked items with their category.
- **Category**: an existing group of the same page linked to exactly one activity; shown to learners as a drop area; named by its first text/button block or "Categoría N".
- **Classify item**: an existing button, text or image block of the same page, outside the activity's category groups, linked to exactly one activity and assigned to exactly one of its categories; items showing the same content are interchangeable.
- **Classification**: the learner's current placement — for each item, the category group it sits in or "unplaced".
- **Check result**: overall right/wrong, right/wrong per item, explanation only when everything is right.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher who has already placed 3 groups and 9 item blocks on a page can link and assign them in a classify activity in under 3 minutes.
- **SC-002**: A learner can classify 8 items into 2 categories and check them in under 45 seconds, by mouse, touch or keyboard alone.
- **SC-003**: In 100% of public lesson views, the item-to-category assignments and the explanation are absent until a correct check or a reveal.
- **SC-004**: For a test set of classifications (including interchangeable items, mixed words and pictures, items spread across rows and non-category groups, and 2 to 6 categories), check results are correct in 100% of cases.
- **SC-005**: Existing pages, activities, groups and homework look and behave exactly as before.

## Assumptions

- Items and categories are linked existing blocks, as in matching and sort, so the teacher styles and places them, and gives them pictures or audio, with the tools she already knows (see Clarifications).
- Each item belongs to exactly one category; there are no distractor items and no item that fits several categories.
- Limits: 2–6 categories and up to 10 items, like the other activities; instruction and explanation ≤ 300 characters.
- Feedback is per item (right category or not); no partial score is stored or shown.
- Learners are anyone, signed in or not; nothing about their attempts is stored; signed-in progress is recorded only through the existing **Continuar**.
