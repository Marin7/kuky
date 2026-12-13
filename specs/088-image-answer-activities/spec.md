# Feature Specification: Image answers for choice activities

**Feature Branch**: `088-image-answer-activities`

**Created**: 2026-12-13

**Status**: Draft

**Input**: User description: "Image answers for choice activities — let a choice activity (block type ACTIVITY, "Añadir actividad") link existing IMAGE blocks of the same page as answers, alongside or instead of buttons."

## Context

Today a choice activity can only use existing **button** blocks of the page as its answers (spec 074: the activity links buttons that sit anywhere in the page layout). Paula wants some questions answered by clicking a **picture** — for example "¿Cuál es la manzana?" with four photos. This feature lets the same activity link existing **image** blocks of the page as answers, mixed freely with buttons, with no other change to how the activity is played, checked or counted.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Student answers a question by clicking a picture (Priority: P1)

A student on a lesson page sees the question "¿Cuál es la manzana?" and four photos. The photos look clickable (hover/focus style). The student clicks the pear: that photo gets a red ring and a "wrong" icon and the activity says the answer is wrong. The student clicks the apple: it gets a green ring and a "right" icon, the activity shows the success feedback and the teacher's explanation, and all answers stop responding. Continuar is now enabled (if this was the last unfinished activity of the page).

**Why this priority**: This is the whole point of the feature — without the student experience nothing is delivered.

**Independent Test**: With an activity already linking image answers (set up directly in the data or via Story 2), open the published lesson page, answer with mouse and with keyboard, and observe the feedback, the lock after the right answer and the Continuar gate.

**Acceptance Scenarios**:

1. **Given** a published page with a playable activity whose answers are four images, **When** a student clicks a wrong image, **Then** that image shows a "wrong" ring and icon, the activity block shows the "wrong" feedback, and the student can try again.
2. **Given** the same page, **When** the student clicks the correct image, **Then** that image shows a "right" ring and icon, the activity block shows the success feedback and the explanation (if any), and every answer of the activity (images and buttons) stops responding.
3. **Given** the same page, **When** the student moves to an image answer with the Tab key and presses Enter or Space, **Then** the answer is checked exactly as with a mouse click.
4. **Given** an activity mixing two buttons and two images, **When** the student answers with either kind, **Then** the behaviour is identical for both kinds.
5. **Given** a signed-in learner on a page whose only activity uses image answers, **When** the activity is not yet answered correctly, **Then** Continuar stays disabled; **When** it is answered correctly, **Then** Continuar becomes available.
6. **Given** an image on the page that is not linked to any playable activity, **When** a student hovers, clicks or tabs to it, **Then** it behaves as an ordinary picture (not focusable, no answer styling, nothing happens).
7. **Given** a slide page or the teacher's preview, **When** the student/teacher answers with an image, **Then** it works the same way as on a scrolling page (the preview checks locally, as today).

---

### User Story 2 - Teacher links images as answers in the page builder (Priority: P1)

Paula adds four image blocks to a page (anywhere — side by side in a row or inside a group) and a choice activity. In the activity editor's answer picker she sees the page's images, each with a small thumbnail (or its alt text), alongside the page's buttons. She links the four images, orders them, marks the apple as correct and saves. Each linked image now shows the badge "Respuesta de una actividad" naming the activity, the activity card lists the four image answers, and the try-it preview works.

**Why this priority**: Without it the teacher cannot create image-answer activities; equal priority to Story 1 since both are needed for the feature to be used.

**Independent Test**: In the builder, link images (and buttons) to an activity, reorder, mark one correct, save, reload the builder and confirm the links, badges, card and try-it preview.

**Acceptance Scenarios**:

1. **Given** a page with images and an activity, **When** Paula opens the activity's answer picker, **Then** every image of the page not linked to any activity is offered for linking, shown with a small thumbnail and its alt text (or a generic "Imagen" label when the alt is empty), clearly distinguishable from buttons.
2. **Given** linked answers, **When** Paula unlinks one, moves one up/down or chooses a different correct answer and saves, **Then** the activity keeps exactly that order and that correct answer.
3. **Given** an activity with 4 linked answers (any mix of buttons and images), **When** Paula tries to add a fifth, **Then** the picker does not allow it (same limit as today).
4. **Given** an image already linked to another activity of any kind (choice, matching, sort, classify…), **When** Paula opens a different activity's answer picker, **Then** that image is not offered; a forced attempt to save such a link is refused.
5. **Given** a linked image, **When** Paula looks at it in the block list, **Then** it carries the "Respuesta de una actividad" badge naming its activity, exactly like a linked button.
6. **Given** an activity whose answers include images, **When** Paula looks at the activity card and its try-it preview, **Then** the card lists the image answers (thumbnail or alt text) and the preview lets her click them with right/wrong feedback.

---

### User Story 3 - Links stay consistent when blocks are deleted (Priority: P2)

Paula deletes an image that was the correct answer of an activity. The activity no longer lists it and no longer has a correct answer; if fewer than two answers or no correct answer remain, the activity is no longer shown to students until she fixes it. Deleting the activity leaves the images on the page as ordinary pictures.

**Why this priority**: Data consistency for an edge flow; the main experience works without it, but broken links would confuse teacher and students.

**Independent Test**: Link images to an activity, delete a linked image (and separately a group containing a linked image, and separately the activity) and check the activity's content, playability and the remaining blocks.

**Acceptance Scenarios**:

1. **Given** an image linked as the correct answer, **When** Paula deletes that image block, **Then** it is removed from the activity's answers and the activity has no correct answer any more.
2. **Given** a group containing a linked image, **When** Paula deletes the group, **Then** the image is removed from the activity's answers (and from the correct answer if it was it).
3. **Given** an activity linking images, **When** Paula deletes the activity, **Then** the images stay on the page as ordinary images.
4. **Given** a library picture used by an image block that is linked as an answer, **When** Paula tries to delete the picture from the image library, **Then** it is refused as today (the picture is in use).

---

### Edge Cases

- **Decorative image as an answer** (empty alt text): students using a screen reader hear a generic label "Respuesta N" (N = its position in page reading order among the activity's answers); a non-empty alt is announced as the answer's name.
- **Answer picture fails to load**: the answer stays visible and clickable — it shows a bordered placeholder with its alt text, or "Respuesta N" when the alt is empty — so the student can still answer.
- **Caption**: an image block's caption belongs to the answer — the whole block (picture and caption) is the clickable target, and the ring surrounds it.
- **Image inside a group or a multi-element row**: works the same as at the top level.
- **Activity not playable** (fewer than 2 existing answers or no correct one among them): the activity is left out of the public lesson and its images stay ordinary pictures, as buttons do today.
- **Draft vs. published**: a link added to the draft has no effect for students until the page is published; checking always uses the published version. A student who answers with an image whose activity was removed by a later publish sees the existing "Esta actividad ha cambiado" message.
- **Large pictures**: image answers keep their current size rules (natural size, never wider than the column, capped height on lesson pages and slides); no resizing is introduced by this feature.
- **Image replaced in the library**: the answer keeps working and shows the new picture (the link is to the block, not to the picture).
- **Answer that is not part of the activity**: checking with an id that is not one of the activity's answers is refused as today.
- **Theory lessons / groups**: a choice activity still cannot be added on a theory lesson or inside a group; linking images does not change this.

## Requirements *(mandatory)*

### Functional Requirements

**Linking (teacher)**

- **FR-001**: A choice activity MUST be able to link existing image blocks of the same page as answers, in addition to button blocks; buttons and images MAY be mixed in one activity.
- **FR-002**: The existing limits MUST stay unchanged: at most 4 answers in total, distinct, kept in the order the teacher chose, and at most one correct answer, which must be one of the linked answers.
- **FR-003**: Saving an activity MUST be refused (validation error) if any linked answer is neither a button nor an image of the same page, or is already linked to another activity of any kind. A block (button or image) can belong to at most one activity across all activity kinds.
- **FR-004**: Images MAY be linked wherever they sit on the page (top level, side by side in a row, or inside a group).
- **FR-005**: The answer picker MUST offer the page's unlinked images next to the unlinked buttons and allow add, unlink, move up/down and choosing the correct answer for both kinds; each image MUST be shown with a small thumbnail and its alt text (a generic label when the alt is empty) so the teacher can tell images apart.
- **FR-006**: A linked image MUST show the "Respuesta de una actividad" badge naming its activity, as linked buttons do; the teacher's view of each linked image block MUST identify the activity it belongs to.
- **FR-007**: The activity card and its try-it preview MUST list and play image answers as well as button answers, including mixed activities.
- **FR-008**: Links MUST keep being stored inside the activity itself and edited through the existing save of the activity block; no new storage and no new endpoint is introduced.
- **FR-009**: The stored name of the correct-answer field MUST stay `correctButtonId` (not renamed) so that no data migration is needed; it now names the correct answer whether it is a button or an image. The answer list field `answerIds` is unchanged.

**Playing (student)**

- **FR-010**: An activity MUST be playable under the same rule as today — at least 2 linked answers that still exist and a correct one among them — counting buttons and images alike; non-playable activities stay out of the public lesson.
- **FR-011**: In the public lesson, each image answer of a playable activity MUST be marked as belonging to that activity (as buttons are today) and MUST NOT reveal which answer is correct. Images that are not answers of a playable activity MUST carry no such mark.
- **FR-012**: A linked image MUST be clickable, keyboard-focusable and activatable with Enter and Space, and MUST have a clear hover and focus style showing it is an answer.
- **FR-013**: Activating an image answer MUST check it exactly as a button answer: right/wrong ring and icon on the activated image, feedback and (when right and present) the explanation in the activity block, unlimited retries, and a right answer locks every answer of the activity.
- **FR-014**: An image answer MUST expose its alt text as its accessible name; an image answer with an empty alt MUST get a generic accessible name "Respuesta N", N being its position, in page reading order, among the activity's answers shown on the page (students never receive the teacher's answer order).
- **FR-015**: Activating an image answer MUST NOT do anything else (no zoom, no lightbox, no navigation).
- **FR-016**: Images not linked to a playable activity MUST remain ordinary, non-interactive pictures (not focusable, no answer styling). An image answer whose picture cannot load MUST still show a visible, clickable placeholder (alt text, or "Respuesta N").
- **FR-017**: Completing an activity with image answers MUST count toward Continuar exactly as today.
- **FR-018**: The feature MUST work on scrolling pages, slide pages and the teacher preview (the preview checks locally, as today).

**Checking (server)**

- **FR-019**: The public answer check for a choice activity MUST accept the id of any linked answer, button or image. The request MUST accept a new neutral field `answerId`; the existing field `buttonId` MUST keep being accepted as an alias for compatibility. If both are sent with different values, or neither is sent, the request is refused (validation error); an id that is not one of the activity's answers is refused as today.
- **FR-020**: Only the published version of a page is used for checking (unchanged).

**Cleanup**

- **FR-021**: Deleting a linked image block — directly or by deleting the group that contains it — MUST remove it from the activity's answers and clear the correct answer if it was that image.
- **FR-022**: Deleting an activity MUST NOT delete its linked images. Moving or rearranging linked images MUST NOT change the links.
- **FR-023**: Deleting a picture from the image library MUST stay refused while any image block (linked or not) uses it.

**Unchanged constraints**

- **FR-024**: Choice activities remain refused on theory lessons and inside groups.

### Key Entities

- **Choice activity**: a page element holding a question (optional), an optional explanation, an ordered list of up to 4 linked answers and which one is correct. Answers are now button or image blocks of the same page.
- **Image block**: an existing page element showing a library picture with alt text and caption. It can now additionally be one answer of one choice activity.
- **Answer link**: the relationship "this block is answer N of that activity", stored only in the activity; a block has at most one such link across all activity kinds.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can build a 4-picture question ("¿Cuál es la manzana?") from images already on a page in under 2 minutes, without leaving the page builder.
- **SC-002**: 100% of image answers can be answered with the keyboard alone (Tab to reach, Enter or Space to answer).
- **SC-003**: For any page, the published lesson as received by a visitor contains no information from which the correct answer of an activity can be derived, for button and image answers alike.
- **SC-004**: Existing choice activities that only use buttons behave exactly as before (same feedback, same lock, same Continuar gate) and need no data change.
- **SC-005**: After deleting any linked image (directly or through its group), no activity refers to a block that no longer exists.
- **SC-006**: Every image answer has a non-empty accessible name.

## Assumptions

- The answer check request gains a neutral `answerId` field and keeps `buttonId` as an accepted alias; the front-end sends `answerId` from now on. This keeps older open pages working.
- `correctButtonId` keeps its name in stored content and admin responses; only its meaning widens (documented in code and in CLAUDE.md).
- The whole image block (picture plus caption, if any) is the answer target; its size and alignment rules are unchanged.
- The right/wrong ring and icon on images reuse the visual language of linked buttons, adapted to frame a picture.
- The thumbnail in the answer picker and on the activity card reuses the existing public image URL of the library picture; no new image sizes are generated.
- The generic label for decorative answers is "Respuesta N" (Spanish, like the rest of the lesson UI), N being the 1-based position in page reading order among the activity's answers.
- Out of scope: picture-only answers that are not existing image blocks, multiple correct answers, linking text blocks as answers, zoom/lightbox, audio on image answers.
- Depends on: spec 074 (linked activity answers), spec 063 (lesson page images), spec 079 (draft/publish), spec 078 (Continuar gate), spec 085 (slide pages).
