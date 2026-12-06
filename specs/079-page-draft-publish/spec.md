# Feature Specification: Draft and Publish for Lesson Pages

**Feature Branch**: `079-page-draft-publish`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Implement a draft-publish feature for page builder. When the teacher creates a new page or edits an existing page, the change should not go to the students immediately, but rather the page should move to a Draft state. Once the teacher presses the publish button, that's when the changes are fully committed."

## Overview

Today every save in the page builder (page title and description, adding/editing/deleting a content block, rearranging rows and groups, linking activity answers) is visible to visitors the moment it is saved. A half-built page, a text with a typo, or an activity whose answers are only half linked can therefore be seen — and played — by students while the teacher is still working.

This feature gives every lesson page two versions: the **published version**, which is the only thing visitors (students, signed-in users and signed-out visitors alike) ever see, and the teacher's **draft**, where all builder work happens. Changes reach visitors only when the teacher presses **Publicar**, and then all of them arrive together.

## Clarifications

### Session 2026-12-06

- Q: Do page reordering and page deletion go through the draft? → A: No — both take effect for visitors immediately, as today; only a page's own content is drafted.
- Q: Is there an "unpublish" action to hide an already-published page? → A: No — a published page stays visible until it is deleted or replaced by a new publish.
- Q: Can the teacher see the whole draft the way a student would before publishing? → A: Yes — a teacher-only **Vista previa** of that page's draft in the normal student layout; activities can be tried, nothing is recorded.
- Q: Can several pages be published at once? → A: No — **Publicar** exists only in the page builder, one page at a time; the Páginas dialog shows states but has no publish action.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Edit a live page without students seeing the work in progress (Priority: P1)

Paula opens an already-published page in the page builder and starts changing it: she rewrites a paragraph, adds an image, moves two blocks side by side and adds a new matching activity. While she works, students who open that lesson keep seeing the page exactly as it was. The builder clearly shows that the page has unpublished changes. When she is happy, she presses **Publicar**; from then on every visitor sees the new version, with all her changes at once.

**Why this priority**: This is the core of the request — no in-progress change may reach students — and it covers the most frequent case (editing existing pages).

**Independent Test**: Take a published page, make several kinds of edits in the builder, open the same page as a student in another browser and confirm it is unchanged; press **Publicar**, reload as the student and confirm every edit is now visible.

**Acceptance Scenarios**:

1. **Given** a published page, **When** the teacher saves any change in the builder (title, description, a block's content, adding or deleting a block, rearranging rows or groups, changing which blocks an activity links or which answer is correct), **Then** visitors still see the previously published page, unchanged.
2. **Given** a published page with saved but unpublished changes, **When** the teacher presses **Publicar**, **Then** visitors see the new version on their next page load, with all the saved changes applied together, and the builder shows the page as published with no pending changes.
3. **Given** a page with unpublished changes, **When** a visitor answers an activity on that page, **Then** the answer is checked against the published version of the activity (its published answers, published correct option and published explanation), never against the draft.
4. **Given** a page with unpublished changes, **When** the teacher closes the builder, signs out and comes back days later, **Then** the draft changes are still there and the page is still marked as having unpublished changes.
5. **Given** a published page with no changes since it was last published, **When** the teacher views it in the builder, **Then** the **Publicar** action is not available (nothing to publish).
6. **Given** a page with saved draft changes (or a never-published page), **When** the teacher opens **Vista previa** from the builder, **Then** they see the draft laid out exactly as students will see it after publishing (rows, groups, images, activities they can try), clearly marked as a preview, while students still see the published version.

---

### User Story 2 - Create a new page privately and release it when ready (Priority: P1)

Paula adds a new page to a lesson that students are already following. The new page starts as a **Borrador** (never published) and does not exist for visitors: the lesson's "Página X de N", the page numbers, previous/next navigation and the course/unit/lesson progress totals all ignore it. When she publishes it, the page appears in its position in the lesson for everyone.

**Why this priority**: Equally central to the request ("creates a new page"); without it, a freshly created empty page would show up to students immediately.

**Independent Test**: In a lesson with 3 published pages, create a fourth page and add content; as a student confirm the lesson still shows "Página X de 3" and progress counts 3 pages; publish the new page and confirm the student now sees 4 pages and the totals include it.

**Acceptance Scenarios**:

1. **Given** a lesson with published pages, **When** the teacher creates a new page, **Then** the new page is in draft state and visitors see neither it nor any count that includes it.
2. **Given** a never-published page placed between two published pages, **When** a visitor navigates the lesson, **Then** they move directly from the page before it to the page after it, and page numbers are contiguous (no gap).
3. **Given** a never-published page, **When** the teacher publishes it, **Then** visitors see it at its position in the lesson and it counts towards lesson, unit and course progress totals.
4. **Given** a lesson whose pages are all never-published, **When** a visitor opens that lesson, **Then** they see the same "no content yet" state as a lesson without pages, and the lesson is skipped where the site looks for "the next lesson with content".
5. **Given** a new theory lesson (whose single page is created automatically), **When** the teacher has not yet published that page, **Then** visitors see the theory lesson as having no content yet.

---

### User Story 3 - See which pages need publishing (Priority: P2)

In the lesson's **Páginas** dialog and in the builder, Paula can see at a glance the state of each page: **Borrador** (never published), **Publicada**, or **Cambios sin publicar** (published, with a newer draft). She does not have to open every page to find out what she forgot to publish.

**Why this priority**: Makes the feature safe to use in practice — without status indicators, forgotten drafts would silently never reach students — but the core visibility rule (Stories 1–2) works without it.

**Independent Test**: Prepare one page of each state in one lesson and confirm the dialog and the builder show the correct status for each, and that the status updates immediately after saving or publishing.

**Acceptance Scenarios**:

1. **Given** a lesson with pages in each of the three states, **When** the teacher opens its **Páginas** dialog, **Then** each page shows its own state label.
2. **Given** a published page with no pending changes, **When** the teacher saves any change in the builder, **Then** the builder and the dialog immediately show **Cambios sin publicar**.
3. **Given** a page with pending changes, **When** the teacher publishes it, **Then** its state becomes **Publicada** everywhere without a manual reload.

---

### User Story 4 - Throw away unpublished changes (Priority: P2)

Paula experiments with a published page and decides she doesn't like the result. She chooses **Descartar cambios**, confirms, and the builder returns to exactly what students currently see.

**Why this priority**: A natural companion of drafts that saves the teacher from undoing many edits by hand, but not required for the core "nothing leaks before publishing" goal.

**Independent Test**: Make several edits to a published page, discard them, and confirm the builder content equals the published version and the state is **Publicada**.

**Acceptance Scenarios**:

1. **Given** a published page with unpublished changes, **When** the teacher chooses **Descartar cambios** and confirms, **Then** the draft becomes identical to the published version (title, description, blocks, arrangement and activity links) and the state becomes **Publicada**.
2. **Given** the discard confirmation, **When** the teacher cancels it, **Then** nothing changes.
3. **Given** a never-published page, **Then** **Descartar cambios** is not offered (there is no published version to return to; deleting the page remains the way to get rid of it).

---

### Edge Cases

- **Unsaved edits when publishing**: if a block editor in the builder has unsaved changes, publishing must not silently drop or silently include them — the teacher is asked to save or discard them first, and publishing includes only saved draft content.
- **Visitor mid-page during publish**: a visitor who already has the old version open and then answers an activity that no longer exists (or has changed) after publishing gets a clear, non-crashing message (e.g. "this activity has changed, reload the page") rather than a wrong verdict computed from the draft.
- **Page completions across publishes**: a page a student completed stays completed after the teacher publishes a new version of it; completion records are never removed by publishing or discarding.
- **Completing a draft-only page**: a page that has never been published cannot be marked complete by learners (it does not exist for them).
- **Deleting blocks that exist in the published version**: deleting a block in the draft hides it only from the draft; visitors keep seeing it until the next publish.
- **Shared image library**: library images used only by a draft, only by the published version, or by both all count as "in use" and cannot be deleted from the library. Replacing an image's file in the shared library still takes effect everywhere immediately (the library is shared, not part of any page's draft).
- **Publishing a page with incomplete activities**: allowed, exactly as saving is today; incomplete (non-playable) activities are left out for visitors as they are now. The builder already shows what each activity is missing.
- **Publishing an empty page** (title only, no blocks): allowed — pages without blocks are valid today.
- **Moving or deleting the lesson, or deleting the page**: these lesson-structure operations keep working as today and apply to both versions at once (deleting a page removes its published version and its draft together).
- **Reordering pages** in the **Páginas** dialog keeps taking effect immediately for visitors (page order is part of the lesson's structure, not of a page's content).
- **Page limit**: never-published pages count towards the existing 50-pages-per-lesson limit, and draft blocks count towards the existing 100-blocks-per-page limit, exactly as today.
- **Two browser tabs**: if the teacher has the builder open in two tabs, publishing publishes the latest saved draft; the existing last-write-wins rule for edits is unchanged.

## Requirements *(mandatory)*

### Functional Requirements

**Two versions per page**

- **FR-001**: Every lesson page MUST have a teacher-only **draft** and, once published at least once, a **published version**. The published version MUST include the page title, description, every content block with its content, the row/group arrangement and every activity's links and answer key, exactly as they were when last published.
- **FR-002**: Every change the teacher saves through the page builder (page title and description; creating, editing, deleting, rearranging, grouping and ungrouping blocks; linking/unlinking activity answers, items, targets, blanks and pairs; choosing correct answers) MUST change only the draft.
- **FR-003**: A newly created page (including the single page created automatically for a theory lesson) MUST start as a never-published draft.
- **FR-004**: Each page MUST be in exactly one of three states: **Borrador** (never published), **Publicada** (published, nothing saved since the last publish or discard), **Cambios sin publicar** (published, and a change has been saved since the last publish or discard — this stays so even if a later edit happens to restore the original content).

**What visitors see**

- **FR-005**: Everything shown to non-teachers — the lesson view, page numbering ("Página X de N"), page navigation, the activity check and reveal answers, the "next lesson with content" link, the "no content yet" state, and the lesson/unit/course progress totals — MUST be based solely on published versions. Never-published pages MUST be entirely invisible to them.
- **FR-006**: No part of a draft (content, answer keys, explanations, links) MUST ever be returned to a non-teacher.
- **FR-007**: Learners MUST be able to mark only published pages as completed; existing completions MUST be preserved when a page is republished or its draft discarded.

**Publishing and discarding**

- **FR-008**: The page builder MUST offer a **Publicar** action, available when the page is in state **Borrador** or **Cambios sin publicar**, that makes the current saved draft the page's published version.
- **FR-009**: Publishing MUST be all-or-nothing: visitors see either the entire previous published version or the entire new one, never a mix, and a failed publish MUST leave the previous published version untouched and tell the teacher it failed.
- **FR-010**: The page builder MUST refuse to publish (with a prompt to save or discard first) while it has unsaved edits open, so that what gets published is exactly what the teacher sees saved. Publishing itself always publishes the latest saved draft.
- **FR-011**: The page builder MUST offer **Descartar cambios** for pages in state **Cambios sin publicar**, behind a confirmation, which resets the draft to an exact copy of the published version.
- **FR-012**: Drafts MUST be saved centrally (not only in the teacher's browser) and persist indefinitely across sessions and devices until published, discarded, or the page is deleted.

**Status visibility**

- **FR-013**: The page builder MUST show the page's current state prominently and update it immediately after each save, publish or discard.
- **FR-014**: The lesson's **Páginas** dialog MUST show each page's state. It offers no publish action; publishing happens only from the page builder, one page at a time (FR-008).
- **FR-015**: The builder's existing previews (block previews and try-it activity previews) MUST show the draft, since that is what the teacher is editing.
- **FR-020**: The builder MUST offer a teacher-only **Vista previa** that shows the page's saved draft in the same layout students see on the lesson page, clearly labelled as a preview. Activities in it MUST be playable against the draft's answers; trying them, or moving through the preview, MUST NOT record progress or completions and MUST NOT change the page's state. Non-teachers MUST NOT be able to open a preview.

**Unchanged behaviour and migration**

- **FR-016**: All pages that exist when this feature is released MUST start in state **Publicada**, with their current content as both the published version and the draft, so nothing visitors see changes on release day.
- **FR-017**: Lesson-structure operations — creating a page (as a draft), reordering pages, deleting a page, moving or deleting a lesson — MUST keep working as today; reordering takes effect for visitors immediately, and deleting a page removes both of its versions.
- **FR-018**: All existing validation rules and limits (block types allowed on theory pages, block and page limits, activity link rules, content normalization and safety rules) MUST apply to the draft exactly as they apply today, and publishing MUST NOT bypass them.
- **FR-019**: A library image MUST count as in use (and be undeletable) while any draft or any published version references it.

### Key Entities

- **Lesson page**: unchanged identity and position within its lesson; now also has a state (Borrador / Publicada / Cambios sin publicar) and the time it was last published.
- **Page draft**: the teacher's working copy of a page's title, description, blocks, arrangement and activity links. Edited by every builder save; visible only to the teacher.
- **Published page version**: the frozen copy of the same information that visitors see, replaced as a whole on each publish. Absent for never-published pages.
- **Page completion** (existing): a learner's record of having completed a page; refers to the page itself, not to a particular version, so it survives republishing.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100% of tested cases, a change saved in the builder is not visible to a visitor (content, page count, navigation, progress totals or activity verdicts) until the teacher presses **Publicar**.
- **SC-002**: After **Publicar**, a visitor sees the complete new version on their next page load, within 2 seconds of the teacher confirming, with no visit ever showing a mix of old and new content.
- **SC-003**: On release day, 100% of existing pages look and behave for visitors exactly as before the release.
- **SC-004**: The teacher can tell which pages of a lesson need publishing from a single screen (the **Páginas** dialog), without opening any page.
- **SC-005**: Publishing a page and discarding its changes each take the teacher no more than 2 clicks (action plus confirmation where applicable).
- **SC-006**: Learners' progress (completed pages, and the completed state of lessons, units and courses as of their published content) is never lost or reduced by publishing or discarding.

## Assumptions

- Draft/publish is **per page**, as the request describes ("the page should move to a Draft state"); there is no lesson-wide, course-wide or multi-page publish in this feature (confirmed in Clarifications).
- Only the teacher (admin) edits pages, so there is no multi-author locking, approval workflow, version history or scheduled publishing; one published version and one draft per page is enough.
- There is no **unpublish** action (confirmed in Clarifications): once a page has been published, the only ways to remove it from visitors are to delete the page or publish different content. A page never goes from Publicada/Cambios sin publicar back to Borrador.
- Page **order** and page **deletion** are lesson structure and stay immediate rather than going through the draft (confirmed in Clarifications); this keeps the Páginas dialog working as today. Units, lessons and courses are not affected by this feature.
- The shared image library is not versioned: uploading, replacing and deleting library images behaves as today (replacing a file updates every page using it at once).
- The teacher, when viewing the public lesson pages as a visitor would, sees the published version like everyone else; the draft is seen in the builder and its **Vista previa**. The preview covers one page at a time (not the whole lesson's drafts together).
- Visitors' activity state is already client-only and resets on reload, so a publish affects them on their next load; no live push to open browsers is needed.
- The existing "Continuar" gating, sign-in note and progress bars keep their behaviour, now counting published pages only.
