# Feature Specification: Audio on Lesson Page Buttons and Flip Cards

**Feature Branch**: `081-lesson-page-audio`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Let's create audio content for activities. An audio can start when the user clicks a button or a flip-card, but we also need a button for disabling audio content on demand for each page which has audio content."

## Overview

Lesson pages are silent today. For a language course this is the biggest gap: learners read "el perro" but never hear it. This feature lets the teacher attach a short **audio clip** (a pronunciation, a sentence, a dialogue, a listening prompt) to the two clickable things a page already has — **buttons** and **interactive (flip) cards**. When a visitor clicks the button, or turns the card, the clip plays.

Because sound is not always welcome (a library, a class in progress, a learner who simply prefers to read), every page that contains audio shows a **mute control** ("Silenciar audio") that switches all audio of the page off on demand, and back on.

Typical uses: a row of picture cards whose backs say "el gato" / "el perro" and also pronounce the word when turned; a "▶ Escucha" button that plays a sentence and an activity below asking what was said; a matching activity pairing audio buttons with pictures.

## Clarifications

### Session 2026-12-07

- Q: When does a flip card's audio play? → A: On every turn, both to the back and back to the front.
- Q: How long is the mute choice remembered? → A: Only for the page currently shown; every page (and every revisit or reload) starts with audio on.
- Q: Where does the mute control sit? → A: A speaker icon button in the lesson title line, just left of the close (X) icon.
- Q: Can a flip card's audio be its only back? → A: No — a card still needs a text or picture back to be complete; audio is always an extra.
- Q: What does clicking a button while its own clip is playing do? → A: It stops the clip; the next click plays it again from the beginning (flip cards are unaffected: every turn plays).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner hears audio when clicking a button or turning a card (Priority: P1)

A learner opens a lesson page. Some buttons and cards carry a small speaker mark showing they have sound. The learner clicks such a button: the clip plays, and the button keeps doing whatever it already did (nothing for a plain button, checking the answer for an activity answer, selecting it in a matching activity). The learner turns a card with sound: the card flips as today and its clip plays.

**Why this priority**: Hearing the language is the value of the feature; without playback nothing else matters.

**Independent Test**: Publish a page with one button and one flip card that each have a clip; open it (signed in or out), click the button and hear its clip, turn the card and hear its clip.

**Acceptance Scenarios**:

1. **Given** a published page with a button that has audio, **When** a visitor clicks it (or activates it with Enter/Space), **Then** the button's clip starts playing from the beginning.
2. **Given** a flip card with audio showing its front, **When** the visitor turns it, **Then** the card flips as today and the clip starts playing.
3. **Given** a flip card with audio showing its back, **When** the visitor turns it back to its front, **Then** the clip plays again from the beginning — every turn, in either direction, plays the card's clip.
4. **Given** a clip is playing, **When** the visitor clicks another element with audio, **Then** the playing clip stops and the newly clicked clip starts from the beginning — at most one clip plays at a time on a page.
5. **Given** a button's own clip is playing, **When** the visitor clicks that same button again, **Then** the clip stops (nothing plays); the next click plays it again from the beginning. The button's existing behaviour (e.g. an activity check or selection) still happens on both clicks.
6. **Given** a button with audio that is part of an activity (answer, drag item, matching item), **When** the visitor clicks it, **Then** the clip plays (or stops, per scenario 5) **and** the button's activity behaviour happens exactly as without audio.
7. **Given** a button or card with audio, **When** the page is shown, **Then** it carries a visible speaker mark, and while its clip is playing it shows that it is playing.
8. **Given** the visitor leaves the page (next/previous page, Continuar, closing the lesson), **Then** any playing clip stops.

---

### User Story 2 - Learner mutes and unmutes the page's audio (Priority: P1)

On a page that has at least one element with audio, the learner sees a mute control. Pressing it silences the page: any playing clip stops immediately, and clicking buttons or turning cards no longer plays anything, while they keep working as normal (cards still flip, activities still check, Continuar gating is unchanged). Pressing it again turns audio back on.

**Why this priority**: Explicitly requested; audio that cannot be switched off is a reason for learners to avoid pages, so it ships together with playback.

**Independent Test**: On a page with audio, press the mute control while a clip plays — it stops; click an audio button — silent, but its normal behaviour still happens; unmute — clicks play again.

**Acceptance Scenarios**:

1. **Given** a page with no element carrying audio, **When** it is shown, **Then** no mute control appears and the page looks exactly as today.
2. **Given** a page with at least one element carrying audio, **When** it is shown, **Then** a mute control — a speaker icon button — is visible in the lesson title line, just left of the close (X) icon, showing whether audio is on or off (speaker / crossed-out speaker).
3. **Given** a clip is playing, **When** the visitor presses the mute control, **Then** the clip stops immediately and the control shows audio as off.
4. **Given** audio is off, **When** the visitor clicks a button or turns a card with audio, **Then** no sound plays and the element's normal behaviour still happens.
5. **Given** audio is off, **When** the visitor presses the mute control again, **Then** audio is on and the next click plays its clip (nothing starts playing by itself).
6. **Given** the visitor muted audio on one page, **When** they move to another page or lesson, **Then** the new page starts with audio on; the mute choice applies only to the page on which it was made.
7. **Given** the visitor muted a page, **When** they leave it and later come back to it (or reload it), **Then** audio is on again — the choice lasts only while that page is shown.

---

### User Story 3 - Teacher manages an audio library and attaches clips in the page builder (Priority: P1)

In the editor of a button or a flip card, Paula chooses **Añadir audio**. A library of clips opens, where she can upload a new clip (or pick one she uploaded before, for example the same pronunciation used in several lessons), listen to it, and choose it. The editor shows the chosen clip with a play control and a way to remove or change it. The card/button preview in the builder plays the clip. Audio follows the draft/publish rules: learners hear a new or changed clip only after she publishes the page.

**Why this priority**: Without a way to add audio there is nothing to play; required for stories 1 and 2.

**Independent Test**: In the builder, upload a clip, attach it to a button, attach the same clip to a flip card on another page, save; reopen and confirm both keep it; publish and check the public pages play it; try to delete the clip from the library and confirm it is refused while used.

**Acceptance Scenarios**:

1. **Given** the button editor or the flip card editor, **When** the teacher chooses **Añadir audio**, **Then** the audio library opens, listing clips newest first with their name and duration, each playable before choosing.
2. **Given** the audio library, **When** the teacher uploads a supported audio file within the size limit, **Then** it is added to the library and can be chosen right away; **When** the file is not a supported audio format (checked from the file's content, not its name) or is over the limit, **Then** the upload is refused with a clear message.
3. **Given** a button or card with a clip, **When** the teacher removes the clip and saves, **Then** the element has no audio; the clip stays in the library.
4. **Given** a clip used by any button or card in a page's draft or published version, **When** the teacher tries to delete it from the library, **Then** the deletion is refused and the message names where it is used (lesson › page), as for pictures.
5. **Given** a clip used in several places, **When** the teacher replaces its file, **Then** every element using it plays the new recording (visitors never hear a stale copy).
6. **Given** a published page, **When** the teacher adds, changes or removes audio on an element, **Then** visitors keep hearing the published version until **Publicar**; **Vista previa** plays the draft's audio and shows the mute control.
7. **Given** a theory lesson (which accepts flip cards but not buttons), **When** the teacher edits a flip card, **Then** she can attach audio to it like on any other page.
8. **Given** the teacher's own page builder, **When** a block has audio, **Then** its card in the builder shows that it has audio, with a control to listen to it.

---

### Edge Cases

- **Clip fails to load or play** (network error, browser cannot decode it): the click still performs its normal behaviour; the speaker mark briefly indicates the clip could not be played; nothing else on the page breaks and no error dialog interrupts the learner.
- **Clip still loading when clicked**: it starts as soon as it can, unless the visitor clicked something else, muted, or left the page meanwhile.
- **Rapid repeated clicks on a button**: clicks alternate play / stop; clips never overlap. A click after the clip has finished on its own plays it again.
- **Flip cards are not stop toggles**: every turn of a card (re)starts its clip from the beginning, even if that clip is still playing.
- **Activity answer locked after a correct answer**: if the button is no longer clickable for the activity, it does not play either (a disabled control does nothing).
- **Drag-and-drop items**: dragging an item does not play its clip; a click (or keyboard selection) on it does.
- **Flip card turned without sound** (muted) and later unmuted: nothing plays until the next turn.
- **Flip card turned quickly back and forth**: each turn restarts the clip; it never overlaps itself.
- **Muted page, then the next page**: the next page starts unmuted; a learner who wants silence mutes each page with audio.
- **Audio does not gate progress**: Continuar never waits for a clip to be played or finished; flip cards still gate Continuar by being turned, whether audio is on or off.
- **Element without audio**: looks and behaves exactly as today (no speaker mark).
- **Page whose only audio sits on blocks hidden from visitors** (incomplete flip card, block missing from the published version): no mute control is shown.
- **Flip card with audio but an empty back**: still incomplete, exactly as today — hidden from visitors and the preview, marked **Incompleta** in the builder; attaching audio never makes a card complete.
- **Group children**: buttons and cards inside a group can carry audio and behave the same.
- **Screen readers**: an element with audio announces that it plays sound (e.g. "con audio"); the mute control is a toggle announced with its current state.
- **Reduced motion**: the playing indicator does not animate for users who ask for reduced motion.
- **Phones**: playback and the mute control work by touch; the mute control, being in the title line at the top of the lesson, is reachable at the top of the page on every screen size and never pushes the close (X) icon off the line.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST provide a shared **audio library** for lesson pages, managed by the teacher only, in which each clip has a name (defaulting to the uploaded file name, editable), a duration and the recording itself.
- **FR-002**: The teacher MUST be able to upload clips in common audio formats (at least MP3, M4A/AAC, OGG and WAV) up to 10 MB each; the format MUST be determined from the file's content, and anything that is not a supported audio file MUST be refused with a clear message.
- **FR-003**: The teacher MUST be able to replace a clip's recording (every element using it then plays the new one) and delete a clip that is not in use; deleting a clip used by any button or flip card in any page's draft or published version MUST be refused, naming up to 5 places where it is used.
- **FR-004**: Every **button** block and every **flip card** block MAY have at most one clip attached; attaching, changing or removing it is done in that block's editor in the page builder and is saved with the rest of the block. Deleting a block never deletes its clip from the library. Audio is always an addition: it never replaces a button's label or a flip card's back, and a flip card still needs a text or picture back to be complete (audio does not change the existing completeness rule).
- **FR-005**: Audio attachments MUST follow the existing draft/publish rules: visitors hear only the published version; changes stay in the draft until the page is published; **Vista previa** plays the draft.
- **FR-006**: When a visitor clicks or keyboard-activates a button with audio, its clip MUST play from the beginning — unless that same clip is currently playing from that button, in which case the click MUST stop it — always in addition to (never instead of) the button's existing behaviour.
- **FR-007**: Every time a visitor turns a flip card with audio — to its back or back to its front — its clip MUST play from the beginning, in addition to the card's existing flip behaviour.
- **FR-008**: At most one clip MUST play at a time on a page: starting a clip stops any other playing clip. Leaving the page MUST stop playback.
- **FR-009**: Audio MUST only ever start as a direct result of a visitor's click, tap or key press; nothing plays automatically when a page opens.
- **FR-010**: Elements with audio MUST show a visible speaker mark to visitors and in the builder, and indicate while their clip is playing; elements without audio MUST look exactly as today.
- **FR-011**: Every page shown to a visitor that contains at least one visible element with audio MUST show a **mute control**: a speaker icon button in the lesson title line, just left of the close (X) icon (on theory lessons too, and in **Vista previa**); pages without audio MUST NOT show it, and the title line then looks as today.
- **FR-012**: While audio is off, no clip MUST play and any playing clip MUST stop at once; all other page behaviour (flipping, activities, Continuar gating, navigation) MUST be unchanged.
- **FR-013**: The mute choice MUST apply only to the page currently shown: every page (including the same page revisited or reloaded) starts with audio on; the choice is never stored and never shared between visitors.
- **FR-014**: Audio MUST NOT affect progress: no clip has to be played or listened to before Continuar, and nothing about listening is recorded.
- **FR-015**: Signed-out visitors MUST hear audio and have the mute control exactly like signed-in learners.
- **FR-016**: Audio recordings MUST be publicly playable by anyone who can see the page (no sign-in), and a replaced recording MUST never be served from a stale cache.
- **FR-017**: The mute control and elements with audio MUST be keyboard-operable and announced to assistive technologies with their state (audio on/off; "plays sound").

### Key Entities

- **Audio clip**: an entry of the shared lesson audio library — name, duration, the recording, a version that changes when the recording is replaced. Can be used by any number of buttons and flip cards; cannot be deleted while used.
- **Audio attachment**: the optional link from one button or flip card block (in a page's draft and/or published version) to one audio clip.
- **Mute state** (not stored): whether audio is on or off for the page currently shown; resets to on whenever a page is shown.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher can upload a clip and attach it to a button or flip card in under 1 minute.
- **SC-002**: A clip starts playing within 1 second of the click on a typical connection (within 0.3 seconds when already played once on that page).
- **SC-003**: Pressing the mute control silences the page immediately (no audible sound after the press), every time.
- **SC-004**: Two clips are never heard at the same time on one page.
- **SC-005**: Pages without audio show no visible or behavioural change (no mute control, no speaker marks).
- **SC-006**: A clip that is in use can never be deleted from the library, and after a file replacement 100% of visitors hear the new recording on their next play.

## Assumptions

- "Audio content for activities" is delivered as audio on **buttons** and **flip cards** — the two click targets named in the request. Because activities link existing buttons as answers, items and matching sides, they gain audio through their buttons automatically. Audio on text, pictures, text boxes, or a standalone audio-player block is out of scope.
- One clip per element. Different clips for a card's front and back, playlists, looping, autoplay and playback-speed controls are out of scope.
- The teacher uploads recordings she has prepared; recording in the browser and text-to-speech are out of scope.
- The audio library is reached only from the page builder's block editors (like the picture library); it is separate from the picture library and from any other media feature of the site.
- Learners get no transcript feature from this spec; teachers can put the text next to the audio (e.g. on the card's back or in a text block) when it matters.
- 10 MB per clip is enough for the short recordings lessons need (several minutes of compressed speech).
- Listening is not tracked or required; the existing gating (activities completed, flip cards turned) is unchanged.
