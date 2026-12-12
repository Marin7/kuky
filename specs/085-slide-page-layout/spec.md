# Feature Specification: Slide Layout for Lesson Pages

**Feature Branch**: `085-slide-page-layout`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "Slide layout for lesson pages (Option A: fixed "slide stage"). The teacher can switch an individual lesson page between the current scrolling layout (FLOW, default) and a SLIDE layout. A SLIDE page is drawn on a fixed 16:9 stage with a fixed design size (e.g. 1280×720 logical pixels) that is scaled uniformly to fit the available screen area between the lesson title line and the bottom ContinueBar, so the whole page is visible without scrolling, like a PowerPoint slide. The existing block model (rows of 1–6, groups, all block types, activities, audio, flip cards) is unchanged and renders inside the stage; links between blocks are by id so activities keep working. The layout mode is part of the page draft and published versions. Builder: a layout toggle per page, the slide shown at stage proportions, and a clear warning when the content does not fit the stage. Drag-and-drop activities must work correctly inside the scaled stage. Small portrait screens fall back to the normal scrolling layout. The vocabulary aside and course outline keep their current positions on xl screens; below xl the vocabulary is reachable without breaking the no-scroll stage. Theory lessons stay scrolling. Teacher preview shows the slide exactly as learners see it. Accessibility: reading and focus order unchanged, respects reduced motion, zoom/text scaling still usable."

## Overview

Today every lesson page is a scrolling column: the page card is as tall as its content, and a long page makes the learner scroll before reaching **Continuar**. For short, visual pages (a picture with a few buttons, a matching activity, a set of flip cards) Paula would rather have the page behave like a **slide**: everything on screen at once, at the same proportions on every screen, with nothing to scroll.

This feature adds a per-page **layout** choice in the page builder:

- **Desplazamiento** (scrolling, the default) — the page works exactly as today.
- **Diapositiva** (slide) — the page's title, description and content blocks are drawn on a **fixed 16:9 slide** with a fixed design size. The slide is scaled up or down as a whole (text, pictures and spacing together) so it fills the space between the lesson title line and the bottom navigation bar, centred, without scrolling. The page looks the same, just bigger or smaller, on a laptop, a large monitor or a tablet in landscape.

Nothing about *what* a page can contain changes: rows of up to 6, groups, every block type, activities, audio, flip cards and vocabulary all keep working on a slide page. Only *how the page is framed on screen* changes.

Typical use: an A1 page shows a picture of a kitchen on the left and six labelled buttons on the right, linked to an activity; as a slide it always fits on the screen as one composed picture, the way Paula designed it.

## Clarifications

### Session 2026-12-12

- Q: What happens when a slide page's content is taller than the slide? → A: Learners see all of it, shrunk further until it fits (never clipped, never scrolling); the builder only warns, publishing is not blocked.
- Q: When does a slide page fall back to the scrolling layout on small screens? → A: Whenever the slide would be shown below 60 % of its design size (narrow phones, phones held sideways, small windows) — a size rule, not a width or device rule.
- Q: How does Paula see the slide while editing in the builder? → A: The usual block list stays; a live slide preview with the fit indicator sits beside it and stays visible while she scrolls on wide screens (from 1280 px), and above the list on narrower ones. No slide-shaped editing canvas.
- Q: Where and how does Paula switch a page's layout? → A: A two-option switch (Desplazamiento / Diapositiva) next to the Publicar bar in the builder, saved to the draft as soon as she changes it — not part of the title/description form.
- Q: Where does content sit on a slide that is shorter than the slide? → A: At the top — title, description and blocks start at the top of the slide and the empty space stays at the bottom (no vertical centring, no per-page choice).
- Q: How wide may a slide get on big screens? → A: On slide pages the centre column grows to use the width left between the course outline and vocabulary columns (the full width when they are absent), but the slide is never shown above 100 % of its design size (1280 × 720); scrolling pages keep today's column width.
- Q: Where is the vocabulary on slide pages below 1280 px? → A: A "Vocabulario (N)" toggle in the bottom navigation bar opens the word list in a panel sliding up from the bottom over the slide; it is closed on every page visit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner sees a slide page without scrolling (Priority: P1)

A learner opens a lesson page that Paula published as a slide. The page's title, description and content appear on a 16:9 slide centred between the lesson title line and the bottom navigation bar, scaled to the largest size that fits. The learner reads it, turns flip cards, plays audio, answers the activities and presses **Continuar**, without scrolling at any point. When they resize the window or turn the tablet, the slide re-fits at once.

**Why this priority**: The no-scroll, presentation-like page is the whole point of the feature.

**Independent Test**: Publish a slide page with a picture, a row of three buttons and a linked activity; open it signed out and signed in on a 1366×768 laptop window, a 1920×1080 window and a tablet in landscape; check that the whole slide is visible with no scrollbar, keeps its proportions, and that the activity and Continuar work.

**Acceptance Scenarios**:

1. **Given** a published page whose layout is Diapositiva, **When** a learner opens it on a screen where the slide fits at 60 % of its design size or more, **Then** the page is drawn on a 16:9 slide, centred, scaled uniformly to the largest size that fits the space between the lesson title line and the bottom navigation bar, and the lesson page does not scroll.
2. **Given** a slide page, **When** the window is resized, the browser is zoomed, or a tablet is rotated, **Then** the slide re-fits to the new space immediately, keeping its proportions and its content arrangement.
3. **Given** a slide page, **When** it is shown, **Then** the page title and the optional description appear at the top of the slide, followed by the content blocks in the same rows and groups as in the builder; the page-number pills, the lesson title line with the close (X) and mute toggle, and the bottom navigation bar stay outside the slide, where they are on scrolling pages.
4. **Given** a slide page with activities, flip cards, audio clips, text boxes, drag-and-drop and matching activities, **When** the learner uses them, **Then** they behave exactly as on a scrolling page — including dragging an item onto a text box, which lands where the pointer is, at any slide size.
5. **Given** a signed-in learner on a slide page, **When** activities are unfinished, **Then** the bottom bar shows Comprobar / Continuar with the same gating as on scrolling pages; signed-out visitors keep their usual navigation and the "sign in to save progress" note.
6. **Given** a page whose layout is Desplazamiento, **When** it is shown, **Then** it looks and behaves exactly as before this feature.
7. **Given** a lesson mixing slide and scrolling pages, **When** the learner moves between pages (previous, Continuar, page pills, browser back/forward, `?pagina=N`), **Then** each page appears in its own layout, with no leftover scroll position or size from the previous page.

---

### User Story 2 - Teacher switches a page to slide layout in the builder (Priority: P1)

In the page builder Paula sets the page's layout to **Diapositiva**. The builder shows her a live, scaled picture of the slide as learners will see it and tells her whether the content fits. She keeps editing blocks as usual; the slide picture and the fit indicator update as she goes. The change is part of the page's draft: learners see it only after **Publicar**, **Descartar cambios** brings back the published layout, and **Vista previa** shows the slide exactly as learners will.

**Why this priority**: Without a way to choose the layout no learner ever sees a slide; required for story 1.

**Independent Test**: Open a published page in the builder, switch it to Diapositiva, check the status turns to "Cambios sin publicar", open Vista previa and see the slide; discard and see it is a scrolling page again; switch again, publish, and see the public page as a slide.

**Acceptance Scenarios**:

1. **Given** a page of a regular (non-theory) lesson, **When** Paula opens it in the builder, **Then** she sees, next to the Publicar bar, a two-option switch Desplazamiento / Diapositiva, showing the page's current draft layout; new pages start as Desplazamiento.
2. **Given** Paula selects a different layout, **When** she clicks it, **Then** it is saved at once (no Guardar button), the slide preview appears or disappears immediately, and the page's draft changes (status "Cambios sin publicar", or stays "Borrador" for a never-published page) and learners keep seeing the published layout until she publishes.
3. **Given** the page's draft layout is Diapositiva, **When** she is in the builder, **Then** a live, scaled slide preview of the draft is shown — beside the block list and staying in view while she scrolls on screens 1280 px or wider, above the block list on narrower screens — with a fit indicator saying either that the content fits the slide or that it is too tall and will be shown smaller to learners (with how much smaller, e.g. "al 80 %").
4. **Given** Paula adds, edits, moves or deletes blocks, or edits the title or description, **When** the change is applied, **Then** the slide preview and fit indicator update without reloading.
5. **Given** a page in Diapositiva layout, **When** Paula clicks **Publicar**, **Then** learners see the page as a slide; **When** instead she clicks **Descartar cambios**, **Then** the draft returns to the published layout.
6. **Given** a page in Diapositiva layout, **When** Paula opens **Vista previa**, **Then** the draft is shown as a slide exactly as a learner on the same screen would see it, with activities checked locally as today.
7. **Given** the Páginas dialog of a lesson, **When** it lists pages, **Then** each slide page carries a small "Diapositiva" mark next to its status badge.

---

### User Story 3 - Too much content still shows completely (Priority: P2)

Paula puts more on a slide page than fits in 16:9 at full size (for example a long text and a big picture). Learners still see all of it: the slide's content is shrunk further, as a whole, until it fits, so nothing is cut off and nobody has to scroll. The builder warned Paula about it, so she can decide to shorten the page or switch it back to scrolling.

**Why this priority**: Prevents lost content, but well-built slides do not need it.

**Independent Test**: Make a slide page whose content is about one and a half slides tall; check the builder's fit indicator warns about it; publish and check the learner sees all content, smaller, without scrolling and without anything cut off.

**Acceptance Scenarios**:

1. **Given** a slide page whose content is taller than the slide at its design size, **When** a learner opens it, **Then** the content is shrunk uniformly until it fits within the slide; nothing is clipped and the page does not scroll.
2. **Given** an activity on a slide page whose feedback or explanation appears only after checking, **When** that text appears and makes the content taller than the slide, **Then** the content re-fits so the feedback is visible, without the slide jumping out of view.
3. **Given** content that would have to shrink below half of its design size to fit, **When** the builder shows the fit indicator, **Then** it shows a stronger warning recommending shortening the page or using Desplazamiento; learners still see all of the content (no minimum size is imposed on them).

---

### User Story 4 - Phones and the vocabulary keep working (Priority: P2)

On a phone (upright or sideways) or a small window, a 16:9 slide would make text too small to read, so whenever the slide would be shown below 60 % of its design size the page is shown as a normal scrolling page. On wide screens the vocabulary box and course outline stay in the side columns as today; on screens without side columns the vocabulary opens over the page instead of below it, so the slide never needs to scroll.

**Why this priority**: Keeps the feature from making pages unusable on small screens.

**Independent Test**: Open a slide page with vocabulary at 375×812 (portrait phone), 812×375 (phone sideways), 1024×768 (tablet landscape) and 1440×900 (desktop, xl); check both phone sizes show the scrolling layout, the tablet shows the slide with a vocabulary button that opens over the slide, and the desktop shows the slide with the vocabulary box and course outline in the side columns.

**Acceptance Scenarios**:

1. **Given** a slide page, **When** the space available would show the slide below 60 % of its design size (e.g. 375×812 or 812×375), **Then** it is shown in the scrolling layout, exactly as a Desplazamiento page, with all its content and activities.
2. **Given** a slide page shown in the scrolling layout because the window was small, **When** the window grows (or the device turns) so the slide fits at 60 % or more, **Then** it switches to the slide layout, and back again when it shrinks; what the learner typed or answered on the page is kept.
3. **Given** a slide page on a screen 1280 px or wider, **When** it is shown, **Then** the vocabulary box (right) and the course outline (left, signed-in learners) stay in their side columns, and the slide uses the full width between them (wider than the column of scrolling pages), up to its design size of 1280 × 720.
4. **Given** a slide page with vocabulary shown as a slide on a screen narrower than 1280 px, **When** it is shown, **Then** the "Vocabulario (N)" toggle sits in the bottom navigation bar, and opening it slides the word list up from the bottom in a panel over the slide (with the usual flag cards); closing it (toggle, close button, Escape or a tap outside the panel) returns to the slide; the page does not scroll; the panel is closed again on every page visit.
5. **Given** a slide page without vocabulary, **When** it is shown at any width, **Then** no Vocabulario toggle appears.

---

### User Story 5 - Theory lessons stay scrolling (Priority: P3)

Theory lessons are one long scrollable page by design, so they do not offer the slide layout.

**Why this priority**: A boundary rule rather than new value.

**Independent Test**: Open a theory lesson's page in the builder and check there is no layout choice; try to set it through the API and get a refusal.

**Acceptance Scenarios**:

1. **Given** the page of a theory lesson, **When** Paula opens it in the builder, **Then** no layout choice is shown and the page is always Desplazamiento.
2. **Given** a request to set a theory lesson's page to Diapositiva, **When** it reaches the server, **Then** it is refused with a validation error and nothing changes.

### Edge Cases

- **Empty slide page** (no blocks, no description): the slide shows only the title at the top, at full size, with the rest of the slide empty; the builder says it fits.
- **Short content**: title, description and blocks start at the top of the slide; the unused space stays at the bottom of the slide (the slide itself keeps its full 16:9 size and position).
- **Very large screen** (e.g. 2560×1440): the slide stops growing at its design size (1280 × 720, 100 %) and is centred, with empty space around it.
- **Very wide, short window** (e.g. 1920×600): the slide is limited by height and centred horizontally with empty space at the sides; it never stretches.
- **Very tall, narrow window** (e.g. a tablet held upright, 768×1024): the slide is limited by width; if that still leaves it at 60 % or more it is centred vertically with empty space above and below, otherwise the page uses the scrolling layout.
- **The 60 % rule and too much content**: the 60 % threshold applies only to fitting the slide itself to the screen; the extra shrink of overfull content (FR-009) never triggers the scrolling fallback.
- **Rows of 4–6 and groups**: on a slide page they are always laid out side by side as at the slide's design width, whatever the real screen width (the slide is scaled as a whole, never re-flowed), so the arrangement Paula built is the one learners see.
- **Images**: on a slide page an image's maximum height is a share of the slide's height, not of the screen's height, so pictures keep the same proportion of the slide on every screen.
- **Browser zoom / text scaling**: zooming the browser in makes the available space smaller and the slide re-fits; pinch-zoom on touch devices remains available to enlarge a part of the slide.
- **Links inside text** on a slide page work as on scrolling pages.
- **Moving a lesson** to another unit, or **reordering pages**, does not change any page's layout.
- **Lesson switched to a different page** while an overlay (vocabulary panel, delete confirmations, etc.) is open: the overlay closes as it does today when the page changes.
- **Never-published page set to Diapositiva**: it stays invisible to learners until published, as any draft.
- **Discard on a never-published page**: still refused as today; the layout is not special.
- **Learner's browser without support for the scaling technique** (very old browsers): the page is shown in the scrolling layout rather than broken.

## Requirements *(mandatory)*

### Functional Requirements

**Layout setting**

- **FR-001**: Each lesson page MUST have a layout, either `FLOW` (Desplazamiento, scrolling) or `SLIDE` (Diapositiva). Existing pages and newly created pages MUST be `FLOW`.
- **FR-002**: The layout MUST exist in both the draft and the published version of a page: changing it changes only the draft and marks the draft changed (only when the value actually changes); **Publicar** copies it to the published version; **Descartar cambios** restores the published value; the page status (Borrador / Publicada / Cambios sin publicar) reflects it like any other draft edit.
- **FR-003**: Only the teacher (admin) MUST be able to change a page's layout, through the existing teacher-only page management; the change MUST take the same page lock as other page edits.
- **FR-004**: A page of a theory lesson MUST always be `FLOW`; a request to set it to `SLIDE` MUST be refused with a validation error (422) and change nothing.
- **FR-005**: The public lesson view MUST carry each page's **published** layout; the teacher's page responses and the draft preview MUST carry the **draft** layout.

**Learner view**

- **FR-006**: When the slide fits the available area at 60 % of its design size or more, a `SLIDE` page MUST render its title, optional description and content blocks inside a 16:9 slide of a fixed design size (1280 × 720 design pixels), aligned to the top of the slide (unused space at the bottom), scaled uniformly (same factor horizontally and vertically) to the largest size that fits the available area between the lesson title line and the bottom navigation bar, **never above 100 %** of its design size, and centred in that area. On `SLIDE` pages the available width is the whole width left between the course outline and vocabulary side columns (or the whole window width when there are none), not the narrower column used by `FLOW` pages.
- **FR-007**: On a `SLIDE` page the lesson page MUST NOT scroll vertically or horizontally at those widths; the slide MUST re-fit immediately on window resize, browser zoom and device rotation.
- **FR-008**: Inside the slide, blocks MUST be laid out as at the slide's design width — rows, groups, side-by-side arrangement and image size limits are computed for the slide, not for the real screen — so the slide looks the same, only scaled, on every screen.
- **FR-009**: When a slide's content is taller than the slide at its design size, the content MUST be shrunk uniformly until it fits inside the slide; content MUST never be clipped or hidden, and the page MUST still not scroll. The fit MUST be recomputed whenever the content's size changes (activity feedback, explanations, revealed answers, images finishing loading).
- **FR-010**: Every block type, every activity type, audio clips, the mute toggle, flip cards, text boxes and the Comprobar/Continuar gating MUST behave on a `SLIDE` page exactly as on a `FLOW` page; dragging in drag-and-drop activities MUST follow the pointer accurately at every slide scale.
- **FR-011**: The lesson title line (with close X and mute toggle), the page-number pills and the bottom navigation bar MUST stay outside the slide, unscaled, in the same places as on `FLOW` pages.
- **FR-012**: When the slide would be shown below 60 % of its design size (available area smaller than 768 × 432 in either direction), a `SLIDE` page MUST be shown in the `FLOW` layout, with identical content and behaviour. The choice MUST be re-evaluated on resize and rotation, and switching between the two MUST keep the page's in-progress state (typed text, placed items, turned cards, activity results).
- **FR-013**: From 1280 px wide, the vocabulary box and the course outline MUST keep their side columns (beside the wider slide column, see FR-006) and the slide MUST fit between them. Below 1280 px, on a `SLIDE` page shown as a slide and having vocabulary, the "Vocabulario (N)" toggle MUST be placed in the bottom navigation bar and open the word list in a panel sliding up from the bottom over the slide, closable with the toggle, a close button, Escape or a tap outside, keeping focus inside while open and returning it to the toggle when closed (closed again on every page visit, as today); on `FLOW` pages the vocabulary stays at the bottom of the page as today.
- **FR-014**: Reading order and keyboard focus order inside the slide MUST be the same row-major order as on a `FLOW` page; scaling MUST NOT change what screen readers announce.
- **FR-015**: Re-fitting the slide MUST happen without animation; the existing flip-card and vocabulary-card animations MUST keep respecting the reduced-motion preference.
- **FR-016**: If the learner's browser cannot render the scaled slide, the page MUST fall back to the `FLOW` layout.

**Teacher tools**

- **FR-017**: The page builder MUST show, for pages of regular lessons, a two-option switch (Desplazamiento / Diapositiva) next to the Publicar bar, separate from the title/description form, bound to the page's draft layout and saved immediately when changed (it does not count as an unsaved edit for the leave-page guard or for Publicar), with an error shown and the previous choice restored if saving fails.
- **FR-018**: When the draft layout is `SLIDE`, the builder MUST show a live, scaled preview of the draft slide (as learners see it) and a fit indicator, placed beside the block list and kept in view while the builder scrolls on screens 1280 px or wider, and above the block list on narrower screens; it MUST NOT appear for `FLOW` pages. The preview is for looking only — blocks are still edited in the block list. The fit indicator has three states: fits; too tall — shown smaller to learners, with the resulting size as a percentage; far too tall (below 50 %) — stronger warning recommending shortening or Desplazamiento. Both MUST update as the draft changes, without a reload.
- **FR-019**: **Vista previa** of a `SLIDE` page MUST render the draft slide exactly as the learner view does on the same screen (including the scrolling fallback below 60 %), with activities checked locally as today.
- **FR-020**: The Páginas dialog MUST mark pages whose draft layout is `SLIDE` with a "Diapositiva" label next to their status badge.
- **FR-021**: All new teacher-facing texts MUST be in Spanish, with entries for the other site languages; learner-facing texts (the vocabulary panel title, its close button) MUST be translated in all site languages.

### Key Entities

- **Lesson page** (existing): gains a **layout** (`FLOW` | `SLIDE`) in its draft and a **published layout** in its published version, copied on publish and restored on discard, alongside the title, description and vocabulary.
- **Slide** (presentation concept, not stored): the fixed 16:9 frame of 1280 × 720 design pixels in which a `SLIDE` page is drawn, and its **fit** — the uniform scale at which it is shown on a given screen, plus the extra content shrink needed when the content is taller than the slide.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Wherever the slide fits at 60 % or more, a published slide page shows 100 % of its content with zero scrolling, at the window sizes 1024×768, 1366×768, 1440×900, 1920×1080 and 2560×1440.
- **SC-002**: The slide keeps a 16:9 ratio within 1 % and the same arrangement of blocks at every tested window size, and is never shown larger than 1280 × 720.
- **SC-008**: At 1920×1080, with the course outline and vocabulary columns present, the slide is shown at 80 % of its design size or more (i.e. clearly larger than the about 900 px column of scrolling pages).
- **SC-003**: After a resize or rotation, the slide has re-fitted to the new space in under 100 ms, with no visible content jump beyond the resize itself.
- **SC-004**: In drag-and-drop activities on a slide page, a dropped item lands on the target under the pointer in 100 % of attempts, at slide scales of 50 %, 100 % and 150 %.
- **SC-005**: Paula can switch a page to slide layout, check its fit and publish it in under 1 minute, without leaving the page builder.
- **SC-006**: Every existing page looks and behaves the same after the feature ships as before it (zero visual or behavioural differences on `FLOW` pages).
- **SC-007**: On a phone, upright (375×812) or sideways (812×375), a slide page is fully usable in the scrolling layout, with text at its normal size; slide text is never shown below 60 % of its design size because of the screen alone.

## Assumptions

- The layout is chosen **per page**, not per lesson, so a lesson can mix slides and scrolling pages; a "set every page of this lesson" shortcut is out of scope.
- The slide's design size is fixed at 1280 × 720 for every page; other aspect ratios (4:3, portrait slides) and a per-page size are out of scope.
- Blocks keep the current rows-and-groups arrangement; free positioning (placing a block at an exact x/y on the slide, resizing it by dragging) is out of scope — it is the possible later "Option B".
- The builder keeps its current block-list editing (drag-and-drop and move buttons unchanged); only a side-by-side, always-visible slide preview and fit indicator are added for slide pages, not a slide-shaped editing canvas.
- Slide backgrounds, themes, transitions between pages and full-screen presentation mode are out of scope.
- Content that is too tall is shrunk for learners rather than clipped or scrolled inside the slide; the builder warning is how Paula learns about it. No minimum shrink is enforced for learners.
- Slides fall back to scrolling below a 60 % fit scale (not a width breakpoint); 1280 px (`xl`) stays the threshold for the side columns, as already used by the lesson page.
- Fitting the slide is done entirely in the browser; the server only stores and serves the layout value.
- Progress, completion and activity checking are unchanged: the server neither knows nor cares whether a page was shown as a slide.
