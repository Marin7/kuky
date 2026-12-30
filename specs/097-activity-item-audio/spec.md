# Feature Specification: Audio on Activity Items

**Feature Branch**: `097-activity-item-audio`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Expand activities by adding audio content to them. The teacher uploads an audio file, assigns it to an interactive item, then on the website there's a sound icon which will play the audio when clicked."

## Overview

The teacher can already attach a clip from the shared audio library to **buttons** and **flip cards** (feature 081). There, clicking the element itself plays the clip. Two things are missing for listening exercises:

- The other items activities are built from — **texts**, **pictures** and **text boxes** — cannot carry audio.
- Listening is tied to acting. Clicking a button that is an answer plays its clip *and* submits it, so a learner cannot listen to the options before choosing.

This feature lets the teacher attach a clip to any item an activity can use, and gives the item its own **sound icon**. Clicking the icon only plays the audio; it never answers, selects, moves or marks the item.

Typical uses: match recordings to pictures; hear a sentence, then type the missing word; put spoken sentences in order; find the sentence that is wrong, with each one read aloud.

## Clarifications

### Session 2026-12-30

- Q: Inside an activity, should clicking an audio button outside its sound icon also play its clip? → A: No. Only the sound icon plays it; clicking the button just answers or selects.
- Q: May an item have audio and no other content? → A: No. Audio is always an extra; every item still needs its text, picture or label.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner listens to an activity item (Priority: P1)

A learner opens a lesson page with an activity whose items carry audio. Each such item shows a sound icon. The learner clicks an icon and hears the clip, as often as they like, then does the activity as usual.

**Why this priority**: Hearing the items is the purpose of the feature.

**Independent Test**: Publish a page with a matching activity whose left items are texts with audio. Click each icon, hear the right clip, and confirm nothing was selected; then complete the activity.

**Acceptance Scenarios**:

1. **Given** a text, picture or text box with audio, **When** the page is shown, **Then** a sound icon appears with the item, and items without audio look exactly as today.
2. **Given** an item with audio, **When** the learner clicks its icon, **Then** the clip plays from the beginning and the item is not answered, selected, moved or marked.
3. **Given** a clip is playing, **When** the learner clicks the same icon, **Then** it stops; the next click plays it from the beginning.
4. **Given** a clip is playing, **When** the learner clicks another item's icon, **Then** the first clip stops and the second starts.
5. **Given** a text or picture with audio in an activity, **When** the learner clicks the item outside its icon, **Then** only the activity's normal action happens and no audio plays.
6. **Given** an item that is placed, matched, sorted or locked after a correct answer, **When** the learner clicks its icon, **Then** the clip still plays.
7. **Given** a linked text box with audio, **When** the learner clicks its icon, **Then** the clip plays and any typed text is kept.

---

### User Story 2 - Teacher attaches audio to an item (Priority: P1)

While editing a text, picture or text box in the page builder, Paula chooses **Añadir audio**, uploads a recording or picks one from the audio library, and saves. The builder shows that the item has audio and lets her listen to it. Learners hear it once she publishes the page.

**Why this priority**: Without attaching audio there is nothing to play; stories 1 and 2 together are the minimum useful feature.

**Independent Test**: Upload a clip from a text's editor, save, reopen the editor and confirm the clip is there; publish and hear it on the public page.

**Acceptance Scenarios**:

1. **Given** the editor of a text, picture or text box, **When** the teacher chooses **Añadir audio**, **Then** the existing audio library opens, where she can upload, listen to and choose a clip.
2. **Given** an item with audio, **When** the teacher changes or removes the clip and saves, **Then** the item uses the new clip or none, and the old clip stays in the library.
3. **Given** a published page, **When** the teacher changes an item's audio, **Then** learners keep hearing the published version until **Publicar**, while **Vista previa** uses the draft.
4. **Given** a clip attached to a text, picture or text box in a draft or published page, **When** the teacher tries to delete it from the library, **Then** the deletion is refused and the message names where it is used.
5. **Given** an item with audio, **When** the teacher links it to an activity, unlinks it, or moves it, **Then** its audio is unchanged.

---

### User Story 3 - Learner listens to answer buttons before choosing (Priority: P2)

A learner sees a question whose answers are buttons with audio. They want to hear every option before deciding.

**Why this priority**: Buttons already have sound, so this improves existing behaviour instead of adding a missing capability. It matters most for choice questions, where every click counts as an attempt.

**Independent Test**: Publish a choice question with two audio buttons, listen to both, and confirm no answer was submitted.

**Acceptance Scenarios**:

1. **Given** a button with audio that is an item of an activity, **When** the learner clicks its sound icon, **Then** the clip plays and nothing is answered or selected.
2. **Given** the same button, **When** the learner clicks it outside the icon, **Then** only the activity action happens and no audio plays.
3. **Given** a button with audio that is not part of any activity, **When** a visitor clicks it, **Then** it plays its clip exactly as today.

---

### Edge Cases

- **Clip cannot be loaded or played**: the icon briefly shows that it failed; the activity keeps working.
- **Page muted**: clicking an icon plays nothing; muting stops a playing clip at once.
- **Drag items**: pressing the icon plays the clip and never starts a drag; dragging the item never plays it. A clip already playing continues while its item is dragged or changes place.
- **Items that look the same but have different clips** (for example, two texts reading "Escucha"): they count as different items wherever an activity treats identical items as interchangeable. Items with the same look and the same clip remain interchangeable.
- **Answer giveaway**: the page never shows learners the clip's library name, which could reveal the answer.
- **Text containing links**: the icon is separate from the text and does not affect its links.
- **Broken picture with audio**: the placeholder still shows the icon and the clip plays.
- **Activity incomplete, or item not linked to any activity**: the item is an ordinary block, and its icon still works.
- **Small screens and slide pages**: the icon stays visible, does not cover the item's text, and can be tapped without hitting the item.
- **Existing content**: published pages with audio buttons and flip cards keep their clips with no action from the teacher. Audio buttons inside activities switch to the sound icon.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The teacher MUST be able to attach at most one clip to each text, picture and text box on a lesson page, in addition to the buttons and flip cards supported today.
- **FR-002**: Attaching, changing and removing a clip MUST be done in the item's own editor, using the existing audio library with its current formats, size limit and upload checks.
- **FR-003**: Every text, picture and text box with audio MUST show a sound icon to visitors, in every activity type that can use the item and also when it belongs to no activity.
- **FR-004**: Activating a sound icon MUST play the clip from the beginning, or stop it if that clip is already playing from that item.
- **FR-005**: Activating a sound icon MUST NOT answer, select, place, move, mark or otherwise change the state of any activity.
- **FR-006**: Activating a text, picture, text box or activity button outside its sound icon MUST NOT play its clip.
- **FR-007**: A button with audio that is an item of an activity MUST offer a sound icon that follows FR-004 to FR-006. This replaces the current behaviour in which clicking such a button also plays its clip. Buttons outside activities and flip cards MUST keep their current audio behaviour.
- **FR-008**: The sound icon MUST remain usable after the item is locked, placed or matched, and after the activity is completed.
- **FR-009**: At most one clip MUST play at a time on a page, and leaving the page MUST stop it. Audio MUST only start from a visitor's own action.
- **FR-010**: The existing mute control MUST appear on every page with at least one visible item with audio, and MUST silence all sound icons.
- **FR-011**: The sound icon MUST show whether its clip is idle, playing or could not be played.
- **FR-012**: The sound icon MUST be reachable and operable by keyboard separately from its item, and MUST be announced to assistive technologies as a control that plays audio, together with which item it belongs to, without revealing the clip's library name.
- **FR-013**: Item audio MUST follow the existing draft, preview, publish and discard rules.
- **FR-014**: A clip used by any item in a draft or published page MUST NOT be deletable, and the refusal MUST name where it is used. Replacing a recording MUST update every item that uses it.
- **FR-015**: Linking, unlinking or moving an item MUST NOT change its audio. Deleting an item MUST NOT delete its clip from the library.
- **FR-016**: Where an activity treats identical items as interchangeable, items with different clips MUST count as different.
- **FR-017**: The builder MUST show which items have audio and let the teacher listen to them there.
- **FR-018**: Listening MUST NOT be required, recorded or counted towards progress.
- **FR-019**: Signed-out visitors MUST be able to use sound icons exactly like signed-in learners.
- **FR-020**: Audio MUST NOT change what an item needs to be valid: a text still needs text, a picture its image, and a button its label.

### Key Entities

- **Audio clip** (existing): a named recording in the shared library, reusable by many items and not deletable while used.
- **Activity item**: a button, text, picture or text box on a lesson page that an activity can use. It may have one clip, which belongs to the item and not to the activity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can upload a recording and attach it to an item in under 1 minute.
- **SC-002**: A clip starts within 1 second of clicking its icon on a typical connection.
- **SC-003**: Across all activity types, 100% of sound icon clicks leave the activity's state unchanged.
- **SC-004**: A learner can listen to every option of an audio question before answering, with zero attempts used.
- **SC-005**: Items without audio, and pages without audio, look and behave exactly as before.
- **SC-006**: Every sound icon can be used with only a keyboard, and by touch on a phone, without triggering its item.

## Assumptions

- "Activities" means the interactive activities on **lesson pages**. Homework, quizzes, the placement test and games are out of scope.
- "Interactive item" means the blocks an activity links: buttons, texts, pictures and text boxes. A category group in a classify activity has no clip of its own, but the text inside it can.
- The activity's instruction has no clip of its own; a separate item with audio placed near it serves that purpose.
- Audio belongs to the item whether or not it is linked, so the teacher can add it before or after building the activity.
- One clip per item. Recording in the browser, text-to-speech, autoplay, speed control, play limits and transcripts are out of scope.
- For audio-led exercises the teacher gives each item a short neutral label, such as "Escucha" or a number.
- Activities created through the JSON import have no audio; the teacher adds it afterwards in the builder.
- The feature depends on the audio library, the mute control and the one-clip-at-a-time playback from feature 081.
