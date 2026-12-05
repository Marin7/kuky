# Feature Specification: Lesson Page Images

**Feature Branch**: `063-lesson-page-images`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "Add the possibility to attach images to lesson pages. The images will be stored in the DB"

## Clarifications

### Session 2026-12-05

- Q: How do images attach to a page? → A: As a block in the same ordered stack as text blocks, placeable anywhere among them (not a separate gallery, not inline inside text).
- Q: Can an image be reused across blocks/pages? → A: Yes. Images live in a shared library: the teacher uploads once and picks the same image in several blocks and pages.
- Q: How large does an image appear to visitors? → A: Natural size, centered, never wider than the text column and never upscaled; smaller images stay small. No per-block size setting.
- Q: Where does the teacher manage the library? → A: Only inside the page builder: the "add image" picker doubles as the library, with replace-file and delete actions on each image. No dedicated admin tab.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Teacher adds an image to a lesson page (Priority: P1)

Images live in a shared **image library**. In the page builder the teacher adds an image block and either uploads a new image file from her computer (which is saved to the library) or picks one already in the library, and sees it appear in the page's content. The image sits in the page's single vertical stack of content, so she can place it between text blocks (for example a diagram between two explanations). She can add several images to the same page, use the same library image in several blocks and pages, swap a block to a different library image, replace the file of a library image (updating everywhere it is used), and remove a block or delete an image from the library.

**Why this priority**: Without the ability to upload and place images there is nothing to show; this is the core value of the feature.

**Independent Test**: Open a lesson page that has one text block, add an image block by uploading a JPEG, confirm it appears after the text block and in the library; add the same library image to a second page; replace the library file with a PNG and confirm both pages show it; remove a block and delete an unused library image; confirm each change.

**Acceptance Scenarios**:

1. **Given** the teacher is in the page builder, **When** she chooses to add an image and uploads a valid image file, **Then** the image is saved to the library and a new image block is added at the end of the page's content, showing it.
2. **Given** the library holds images, **When** the teacher adds an image block and picks one, **Then** a new block at the end of the page shows that image, and the same image may be used in other blocks and pages.
3. **Given** a page with several blocks, **When** the teacher reorders blocks, **Then** image blocks move like text blocks and keep the picture they hold.
4. **Given** an existing image block, **When** the teacher swaps it to another library image, **Then** the block shows the new picture and its position is unchanged.
5. **Given** a library image used by several blocks, **When** the teacher replaces its file, **Then** every block using it shows the new picture.
6. **Given** an existing image block, **When** the teacher removes it after confirming, **Then** the block disappears, the remaining blocks keep their relative order, and the image stays in the library.
7. **Given** a library image used by at least one block, **When** the teacher tries to delete it from the library, **Then** the deletion is refused with a message saying where it is used (see Assumptions); an unused image can be deleted and is then unreachable by anyone.
8. **Given** the teacher selects a file that is not an allowed image type, or larger than the allowed size, **When** she uploads it, **Then** the upload is refused with a clear message and nothing changes.
9. **Given** a page already holding the maximum number of blocks, **When** the teacher tries to add an image block, **Then** it is refused with a clear message (image blocks count toward the same limit as text blocks).
10. **Given** a non-teacher user (a student or a signed-out visitor), **When** they try to upload, browse the library, replace, reorder or delete an image or image block, **Then** the action is refused.

---

### User Story 2 - Visitors see the images on the lesson page (Priority: P1)

A visitor opens a lesson page and sees its images inline with the text, in the order the teacher arranged them. Images scale to fit the screen on phones and desktops without distortion or horizontal scrolling. Pages without images look exactly as before.

**Why this priority**: Uploading is only useful if learners see the result, and existing pages must not regress.

**Independent Test**: Open a page with text, an image, then more text as a signed-out visitor on a desktop and a phone-sized screen; confirm the image appears in order, fits the width, and the page without images is unchanged.

**Acceptance Scenarios**:

1. **Given** a page containing an image block, **When** any visitor (signed in or not) opens it, **Then** the image appears at its position among the other blocks.
2. **Given** a narrow screen, **When** the visitor views an image wider than the screen, **Then** it shrinks to fit with its proportions preserved.
3. **Given** a page with no image blocks, **When** a visitor opens it, **Then** it looks and behaves exactly as before this feature.
4. **Given** the teacher replaces an image's file or swaps a block's image, **When** a visitor next opens or reloads the page, **Then** they see the current state, never the old picture.
5. **Given** an image that cannot be loaded, **When** the page renders, **Then** the rest of the page still works and the image slot shows its alternative text rather than breaking the layout.

---

### User Story 3 - Teacher adds a description and optional caption (Priority: P2)

For each image block the teacher writes a short alternative description (so the picture is accessible to screen-reader users and shown if the image fails to load) and may add a visible caption beneath it. These belong to the block, not the library image, so the same picture can carry different descriptions and captions on different pages. She can edit both later without touching the picture.

**Why this priority**: Improves accessibility and teaching value, but images are already useful without it.

**Independent Test**: Add an image with a description and caption, confirm the caption appears under the picture for visitors and the description is exposed as its alternative text; edit both and confirm the picture is untouched.

**Acceptance Scenarios**:

1. **Given** an image block, **When** the teacher enters a description and a caption and saves, **Then** visitors see the caption under the image and assistive technology reads the description.
2. **Given** an image block with no caption, **When** a visitor views it, **Then** no empty caption area is shown.
3. **Given** a description or caption longer than the allowed length, **When** the teacher saves, **Then** the save is refused with a clear message.
4. **Given** the teacher leaves the description empty, **When** she saves, **Then** the image is accepted and treated as decorative (no spoken description).

---

### Edge Cases

- Uploading a file whose name or extension says "image" but whose contents are not a genuine image of an allowed type: refused.
- Two teachers editing the same page at once: block positions stay contiguous, and the block limit is never exceeded.
- Interrupted or failed upload: no half-created block or library entry remains.
- Deleting a lesson page or lesson removes its image blocks; the library images stay available for reuse.
- Two teachers editing the library at once (one deleting an image while another picks it): the pick or the delete is refused cleanly, never leaving a block without a picture.
- A very large library: the picker remains usable (images shown as small previews, newest first).
- Images with embedded orientation or very large pixel dimensions display upright and still fit the layout.
- Very slow connections: the page text and layout are usable while images load, and images are not fetched all at once for pages far from the visitor's view.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to add an image block to a lesson page, either by uploading a new image file (saved to the library) or by picking an existing library image, from the page builder; it is appended at the end of the page's content.
- **FR-002**: Image blocks MUST live in the same ordered stack as text blocks, count toward the same per-page block limit, and be reorderable, deletable and positionable like text blocks.
- **FR-003**: The system MUST accept only JPEG, PNG, WebP and GIF images, verified from the file's actual contents rather than its name, and refuse anything else with a clear message.
- **FR-004**: The system MUST refuse images larger than 5 MB with a clear message stating the limit.
- **FR-005**: Uploaded images MUST be stored by the application's own data store (not on an external service or the web server's file system) so they are included in its backups.
- **FR-006**: The teacher MUST be able to swap an image block to a different library image without changing its position, replace a library image's file (updating every block that uses it), and remove an image block (which leaves the library image in place).
- **FR-007**: The teacher MUST be able to set, for each image block, an optional alternative description (up to 200 characters) and an optional visible caption (up to 200 characters), and edit them without changing the picture.
- **FR-008**: Only the teacher can upload, browse the library, replace, edit, reorder or delete images and image blocks; all other users, including signed-out visitors, are refused.
- **FR-009**: Every visitor, signed in or not, MUST be able to view the images of a lesson page in their block position, matching the visibility of the page's text.
- **FR-010**: Images MUST display at their natural size, centered, never wider than the text column and never enlarged beyond their natural size; wider images scale down with proportions preserved, and nothing causes horizontal scrolling.
- **FR-011**: When a replaced image is requested again, the visitor MUST NOT get the old picture; unchanged images SHOULD be reusable by the browser without re-downloading.
- **FR-012**: Deleting a library image MUST remove its stored data so it is no longer reachable; deleting an image block, its lesson page, or its lesson MUST NOT delete the library image.
- **FR-013**: A failed or invalid upload MUST leave the page's blocks and the library exactly as they were.
- **FR-014**: Pages without image blocks MUST look and behave exactly as before.
- **FR-015**: The page builder MUST warn about unsaved changes involving images in the same way it does for text.
- **FR-016**: The page builder's image picker MUST double as a teacher-only image library, listing all uploaded images as previews with upload, replace-file and delete actions, and showing how many blocks use each image. There is no separate admin tab for it.
- **FR-017**: The system MUST refuse to delete a library image that any block uses, naming where it is used; unused images can be deleted.

### Key Entities

- **Image block**: A content block of a lesson page that references one library image, plus an optional alternative description and optional caption. Has a position in the page's ordered stack of blocks, shared with text blocks.
- **Library image**: A stored picture shared across the whole site: binary content, type, size, original file name, upload date and a revision marker that changes whenever the file is replaced. Can be referenced by any number of image blocks; cannot be deleted while referenced.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can add an image to a page, from choosing the file to seeing it in place, in under 30 seconds for a typical (under 2 MB) picture.
- **SC-002**: 100% of uploads that are not genuine JPEG/PNG/WebP/GIF files, or exceed 5 MB, are refused with a message the teacher can act on, and none leave a block or library entry behind.
- **SC-003**: A visitor sees a page's images in the teacher's chosen order on 100% of page views, with no horizontal scrolling on screens 320 px wide and up.
- **SC-004**: After the teacher replaces an image's file or swaps a block's image, 100% of subsequent visitor page loads show the current state, on every page using it.
- **SC-005**: Opening a lesson page with images is not noticeably slower to become readable than the same page without them: text is usable before images finish loading.
- **SC-006**: Every non-decorative image published with a description is exposed to screen readers with that description.
- **SC-007**: Placing an image already in the library on another page takes under 15 seconds and requires no re-upload.

## Assumptions

- Builds on 062-page-content-blocks: images are a new block type in the existing single vertical stack, as 062 anticipated; the per-page limit of 30 blocks is shared. Buttons remain a separate future spec.
- Only the teacher uploads images; students and visitors cannot.
- Allowed types are JPEG, PNG, WebP and GIF (SVG is excluded because it can carry executable content). Maximum size 5 MB per image is a reasonable default; no automatic resizing or compression is required.
- One image per block; galleries, cropping, alignment and size options (images are centered at natural size) and image editing are out of scope. The library is a flat list (no folders, tags or search) in this feature.
- Deleting a library image that is still used is refused rather than cascading (default; a block must never lose its picture silently).
- Storing in the database is a stated requirement from the owner; the 5 MB cap bounds each image, and reuse via the library avoids storing duplicates.
- Image display is public, like the lesson page itself; no per-student access control.
- Unsaved page-builder behavior follows the existing guard for text edits.
