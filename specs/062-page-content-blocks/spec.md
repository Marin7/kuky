# Feature Specification: Page Content Blocks (Text)

**Feature Branch**: `062-page-content-blocks`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Page content blocks foundation and text blocks (spec 062). Builds on 061-lesson-pages. A lesson page (title + optional description) gains an ordered list of content blocks below its description, authored by the teacher from the admin panel and rendered on the public lesson page. This spec covers only the foundation plus one block type, rich text. Images (063) and buttons (064) are separate future specs."

## Clarifications

### Session 2026-12-05

- Q: Can text-block links point to other pages of the site? → A: Yes. Same-site paths (e.g. `/unidades/abc`) are allowed and open in the same tab; external links open in a new tab.
- Q: How many heading levels does the text editor offer? → A: Two (a section heading and a smaller subheading); the page title remains the only top-level heading.
- Q: Where does the teacher edit a page's blocks? → A: In a dedicated full-width page builder for that page, opened from the **Edit** action on the page in the Páginas dialog, with a way back to the page list. (Revised after implementation: the builder also holds the page's title and description, and the list shows only Edit and Delete.)
- Q: Does the editor include a separate preview of the visitor view? → A: No. The editor shows the formatting as she types; she checks the public page after saving. There is no draft mode.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds and edits formatted text on a page (Priority: P1)

In the admin panel the teacher opens a lesson page and sees its content area, initially empty. She adds a text block and writes formatted text in it: bold, italic, headings, bulleted and numbered lists, and links. She can add several text blocks to the same page, edit any of them later, and delete one she no longer wants. Saved changes are what visitors see the next time they open the page.

**Why this priority**: Without the ability to author blocks there is nothing to display; text is the first and only block type in this feature, so this is the core value.

**Independent Test**: Pick a lesson page with no blocks, add a text block containing a heading, a bold phrase, a bulleted list and a link, save it, then edit the text and delete a second block added for the purpose; confirm the page's block list reflects each change.

**Acceptance Scenarios**:

1. **Given** the teacher chooses **Edit** on a lesson page that has no blocks, **When** the page builder opens, **Then** she sees an empty state and an option to add a text block.
2. **Given** the teacher adds a text block and types formatted text (bold, italic, a heading, a list, a link), **When** she saves, **Then** the block is stored at the end of the page's content with that formatting intact.
3. **Given** a page with several blocks, **When** the teacher edits one block's text and saves, **Then** only that block changes and the others are untouched.
4. **Given** a page with several blocks, **When** the teacher deletes one after confirming, **Then** it disappears and the remaining blocks keep their relative order.
5. **Given** a page already holding the maximum number of blocks, **When** the teacher tries to add another, **Then** it is refused with a clear message.
6. **Given** the teacher saves a text block that is empty (no visible text) or longer than the allowed length, **When** she saves, **Then** the save is refused with a clear message and nothing is changed.
7. **Given** a non-teacher user (including a student or a signed-out visitor), **When** they try to create, edit, reorder or delete blocks, **Then** the action is refused.

---

### User Story 2 - Visitors read the page's content (Priority: P1)

A visitor opens a lesson page. Below the page's title and description they see its content blocks in the order the teacher arranged them, with the formatting she applied. Links in the text open normally. Pages without blocks look exactly as they do today.

**Why this priority**: Authoring is only useful if learners can see the result; existing pages must not regress.

**Independent Test**: Open a page that has three text blocks as a signed-out visitor and confirm they appear in order below the title/description with their formatting; open a page that has no blocks and confirm it is unchanged from before this feature.

**Acceptance Scenarios**:

1. **Given** a page with several text blocks, **When** a visitor opens it, **Then** the blocks appear below the title and description, in the teacher's order, with headings, emphasis, lists and links rendered.
2. **Given** a page with no blocks, **When** a visitor opens it, **Then** it looks and behaves exactly as before this feature (no empty gap or placeholder).
3. **Given** a visitor who is not signed in, **When** they open a page with blocks, **Then** they see the blocks like any other visitor.
4. **Given** the teacher saves a change, **When** a visitor next opens or reloads the page, **Then** they see the updated content without further action.
5. **Given** the visitor moves between pages of the lesson, **When** each page loads, **Then** each page's own blocks are shown (no content from other pages).

---

### User Story 3 - Teacher reorders blocks (Priority: P2)

On a page with several blocks the teacher can move a block up or down to change the order in which visitors see them.

**Why this priority**: Useful for correcting mistakes and for building longer pages, but a page is usable with creation order alone.

**Independent Test**: With three blocks A, B, C, move C above A and confirm the visitor view shows C, A, B.

**Acceptance Scenarios**:

1. **Given** a page with several blocks, **When** the teacher moves a block up or down, **Then** the new order is saved and shown to visitors on next view.
2. **Given** the first block, **When** the teacher looks for "move up", **Then** it is not offered; likewise "move down" on the last block.
3. **Given** a single block, **When** the teacher views it, **Then** no move controls are offered.

---

### User Story 4 - Blocks follow their page and are safe to display (Priority: P2)

Blocks belong to their lesson page: deleting a page removes its blocks, and moving or reordering a lesson never affects them. Text entered by the teacher is shown to the public, so anything that could run scripts or otherwise harm visitors is never displayed.

**Why this priority**: Keeps existing management consistent and protects visitors, but is secondary to authoring and reading.

**Independent Test**: Delete a page that has blocks and confirm they are gone; paste text containing script content or an unsafe link into a block and confirm visitors see it neutralized.

**Acceptance Scenarios**:

1. **Given** a page with blocks, **When** the teacher deletes the page, **Then** its blocks are deleted with it and are no longer accessible.
2. **Given** a lesson with block-bearing pages, **When** the teacher moves the lesson to another unit, **Then** its pages keep all their blocks.
3. **Given** the teacher submits text containing executable script content, event-handler attributes, or links whose destination is not a web, email, phone or same-site address, **When** the text is saved or displayed, **Then** the unsafe parts are removed and never reach visitors, while the permitted formatting is kept.
4. **Given** a link the teacher adds to an external site, **When** a visitor clicks it, **Then** it opens in a new tab without giving the destination site any control over the lesson page.
5. **Given** a link the teacher adds to another page of the site (e.g. `/unidades/abc`), **When** a visitor clicks it, **Then** it opens in the same tab.

---

### Edge Cases

- A text block containing only whitespace or empty formatting (e.g. an empty paragraph) is treated as empty and refused.
- Pasting formatted text from a word processor or web page keeps only the permitted formatting (bold, italic, headings, lists, links); everything else (colors, fonts, images, tables) is dropped rather than shown inconsistently.
- Very long text within the limit wraps cleanly on phone-sized screens; long unbroken strings and long link addresses never cause horizontal scrolling.
- Two edits to the same block in quick succession: the last saved version wins; no duplicate blocks are created.
- Two block creations racing at the limit never push a page past the maximum.
- Two reorder actions racing never leave gaps, duplicates or an inconsistent order.
- A visitor viewing a page while the teacher deletes a block sees a valid page on the next load, never a broken screen.
- A teacher closing the editor with unsaved changes is warned before the changes are lost.
- A page that existed before this feature has no blocks and behaves as before.
- Page description and title are unchanged by this feature; blocks never replace them.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A lesson page MUST be able to hold from 0 to 30 ordered content blocks; a page starts with none, and existing pages are unaffected.
- **FR-002**: Each block MUST have a type and type-specific content. This feature delivers exactly one type, **text**; the block model MUST allow further types (e.g. images, buttons) to be added later without restructuring existing blocks or pages.
- **FR-003**: Blocks MUST be a single vertical stack in a defined order; positions are contiguous with no gaps or duplicates after any create, delete or reorder.
- **FR-004**: The teacher MUST be able to add a text block to a page; a new block is added at the end.
- **FR-005**: The text editor MUST support bold, italic, two heading levels (a section heading and a smaller subheading), bulleted lists, numbered lists and links, and MUST NOT offer other formatting. Any other heading level in submitted or pasted text MUST be converted to the nearest of the two permitted levels.
- **FR-006**: The teacher MUST be able to edit the content of any existing block and save it.
- **FR-007**: The teacher MUST be able to delete a block, after confirming; remaining blocks keep their relative order.
- **FR-008**: The teacher MUST be able to move a block up or down; the first block cannot move up and the last cannot move down.
- **FR-009**: The system MUST refuse to add a block when the page already holds 30, with a clear message.
- **FR-010**: A text block MUST contain visible text and MUST NOT exceed 10,000 characters of text content; invalid input MUST be rejected with a clear message and leave the data unchanged.
- **FR-011**: Text content MUST be sanitized by the system before it is stored or served so that only the permitted formatting remains: scripts, event-handler attributes, embedded objects and all other markup are removed, and links are limited to web (http/https), email, phone and same-site destinations. A same-site destination is a path starting with a single `/` (not `//`), pointing at a page of this site.
- **FR-012**: External links (web, email, phone) in text blocks MUST open in a new tab in a way that gives the destination site no control over the lesson page; same-site links MUST open in the same tab.
- **FR-013**: The visitor view of a lesson page MUST show the page's title and description as today, followed by its blocks in order, rendered with the permitted formatting.
- **FR-014**: A page with no blocks MUST render identically to how it rendered before this feature.
- **FR-015**: Blocks MUST be viewable by anyone, signed in or not, consistent with how lesson pages are visible today.
- **FR-016**: Only the teacher MUST be able to create, edit, reorder or delete blocks; all other users, including students and signed-out visitors, MUST be refused.
- **FR-017**: Deleting a lesson page MUST also delete its blocks; moving a lesson to another unit MUST keep its pages' blocks.
- **FR-018**: Changes saved by the teacher MUST be visible to visitors the next time they open or reload the page, with no further action.
- **FR-019**: Each page in the admin panel's existing page list for a lesson MUST offer **Edit** and **Delete**, plus **move up / move down** controls to change the page's position within the lesson (the first page cannot move up, the last cannot move down; the new order persists and is what the public lesson shows). **Edit** opens a dedicated full-width page builder where the teacher edits the page's title and description *and* its content blocks (add, edit, reorder, delete), with a clear way back to the page list. Creating a page from the list adds it with a placeholder title ("Página N") and opens it directly in the page builder; title and description are no longer edited in the list.
- **FR-020**: The teacher MUST be warned before discarding unsaved changes to a block.
- **FR-021**: The visitor lesson-page view MUST obtain a page's blocks together with the lesson's existing data, so moving between pages of a lesson stays instant (no per-page loading step).

### Key Entities

- **Content Block**: One element in a lesson page's vertical stack. Has a type (only "text" in this feature), a position within its page, and type-specific content (for text: formatted text). Belongs to exactly one lesson page; deleted with it.
- **Lesson Page** (existing): Gains 0–30 ordered content blocks below its title and description. Its title, description, own ordering and creation/deletion rules are unchanged, except that deleting it removes its blocks.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can add a formatted text block to a page and see it reflected for visitors within one reload, in under 2 minutes from opening the page's content.
- **SC-002**: 100% of pages that had no blocks before this feature look and behave exactly as before.
- **SC-003**: 100% of test inputs containing script content, event-handler attributes or link destinations other than web/email/phone/same-site are neutralized before reaching visitors, while the permitted formatting is preserved.
- **SC-004**: 0 non-teacher users can create, modify, reorder or delete a block.
- **SC-005**: No page ever holds more than 30 blocks, including when the teacher adds blocks rapidly.
- **SC-006**: After any sequence of add, delete and reorder actions, 100% of pages show their blocks in exactly the order the teacher last arranged, with no gaps or duplicates.
- **SC-007**: A page with up to 30 blocks appears to the visitor in under 2 seconds on a typical connection and is readable and operable without horizontal scrolling on phone-sized screens.
- **SC-008**: Moving to another page within a lesson shows that page's blocks with no visible loading delay.

## Assumptions

- Only a **text** block type exists in this feature. Images (spec 063) and buttons (spec 064) are separate future specs; this feature only guarantees the structure can accommodate them.
- Blocks are a single vertical stack: no columns, side-by-side placement, free-form positioning or per-block styling (colors, sizes, alignment).
- The page title and optional description from spec 061 stay as they are; blocks appear below them and do not replace them.
- No draft/publish workflow and no separate preview: saving a change makes it live immediately, consistent with how pages, lessons and units behave today. The editor shows the formatting as the teacher types, and she verifies the result on the public page.
- Limits are 30 blocks per page and 10,000 characters of text per block; they are generous for lesson content and can be revisited without changing the model.
- Reordering is by move up/move down controls; drag-and-drop is not required.
- Existing pages migrate with zero blocks; no content is converted from page descriptions.
- Content is Spanish-language UI text, consistent with the rest of the site; the text blocks themselves hold whatever language the teacher writes.
- Depends on the existing Lesson Pages feature (`specs/061-lesson-pages/`) for page identity, the admin pages dialog, and the public lesson view.
