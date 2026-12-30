# Feature Specification: Face-to-Face Scene Activity

**Feature Branch**: `099-face-to-face-scene`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Implement another activity type like Face-to-face scene where the student will have a conversation with either Paula/Martin/Chica. Very similar to whatsapp activity, but it will use humans with text-bubbles or audio."

## Overview

A new activity for lesson pages in which the learner talks in person with one of the course's characters: **Paula**, **Martin** or **Chica** (the grey cat). The character is drawn large, facing the learner, and speaks through a speech bubble or a voice clip. The learner answers, and the character says the next line.

It follows the rules of the existing chat activity (`specs/098-chat-conversation-activity/`): the teacher writes a list of **lines**, each one text or audio, and after each line the learner chooses a reply, writes a reply, or just listens.

Three things are different:

| | Chat activity | Face-to-face scene |
|---|---|---|
| Who speaks | A contact with any name and a neutral avatar | Paula, Martin or Chica, drawn in the scene |
| What is on screen | The whole message history | Only the current exchange, as in real speech; the full conversation is shown at the end |
| A line without a reply | The next message arrives by itself | The learner presses **Continuar**, so that no line disappears before it is read or heard |

## Clarifications

### Session 2026-12-30

- Q: Who can speak in a scene? → A: One character per scene, who speaks every line.
- Q: Can the character's expression change? → A: No. One friendly expression throughout the scene.
- Q: Is the text of an audio line shown when the scene ends? → A: No. Audio lines never have a transcript, as in the chat activity.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner talks with a character by choosing replies (Priority: P1)

A learner opens a lesson page and sees Paula facing them, with a speech bubble: "¡Hola! ¿Cómo te llamas?". Below are three replies. The learner picks the right one, it appears in their own bubble, and Paula says her next line. This continues until the conversation ends.

**Why this priority**: This is the core of the activity. With text lines and options alone it is already a complete exercise.

**Independent Test**: Publish a page with a three-line scene using options, and complete it, choosing a wrong reply once along the way.

**Acceptance Scenarios**:

1. **Given** a scene, **When** the page is shown, **Then** the learner sees the character, the character's name, the first line and its three replies, but no later line.
2. **Given** a line with three options, **When** the learner picks the right one, **Then** it appears in the learner's bubble and the character's next line replaces the previous one.
3. **Given** a line with three options, **When** the learner picks a wrong one, **Then** it is marked wrong and can no longer be picked, the character stays on the same line, and the learner can choose again.
4. **Given** a line that expects no reply and is not the last, **When** it is shown, **Then** the learner sees **Continuar**, and the next line appears only when they press it.
5. **Given** the last line has been reached and every reply given, **When** the scene ends, **Then** the activity is marked as completed, and the whole conversation and the explanation (if any) can be read.

---

### User Story 2 - Teacher creates a scene (Priority: P1)

While editing a lesson page, the teacher adds a face-to-face scene, picks Paula, Martin or Chica, writes the lines in order and sets the reply for each one. They try the scene in the builder and publish the page.

**Why this priority**: Learners have nothing to do until scenes can be written. Stories 1 and 2 together are the minimum useful feature.

**Independent Test**: Create a scene with option replies, change its character, reorder two lines, try it in the builder, save, reopen, publish, and see it on the public page.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** the teacher adds a face-to-face scene, **Then** they can enter an instruction, choose one of the three characters by picture and name, and enter the lines and an explanation.
2. **Given** a scene with lines, **When** the teacher changes the character, **Then** the lines and replies are kept.
3. **Given** the editor, **When** the teacher adds, edits, reorders or removes a line, **Then** the reply set for it stays with it.
4. **Given** an incomplete scene, **When** the teacher views it in the builder, **Then** it says what is missing, and visitors do not see the activity.
5. **Given** a complete scene, **When** the teacher tries it in the builder, **Then** it behaves as it will for learners, and it can be started again.
6. **Given** a published scene, **When** the teacher edits it, **Then** learners keep seeing the published version until it is published again.

---

### User Story 3 - Character speaks with audio (Priority: P2)

Instead of a text bubble, Martin speaks out loud. The learner sees Martin with a bubble that holds a play button, listens as many times as they want, and replies.

**Why this priority**: Listening to a person and answering is the closest exercise to real conversation, but the scene is already useful with text.

**Independent Test**: Publish a scene whose first line is audio, play it twice, stop it once, reply, and play it again from the conversation shown at the end.

**Acceptance Scenarios**:

1. **Given** the editor, **When** the teacher sets a line to audio, **Then** they pick or upload a clip in the existing audio library, and the line has a clip instead of text.
2. **Given** an audio line, **When** it is shown, **Then** the bubble has a play control, no transcript, and nothing that names the clip.
3. **Given** an audio line, **When** the learner plays it, **Then** it starts from the beginning and the scene shows that the character is speaking until it ends; activating it again while it plays stops it.
4. **Given** a completed scene with audio lines, **When** the learner reads the whole conversation, **Then** each audio line can still be played there.
5. **Given** a clip used in a draft or published scene, **When** the teacher tries to delete it from the library, **Then** the deletion is refused and the message names where it is used.

---

### User Story 4 - Learner writes the reply (Priority: P2)

Chica asks "¿De dónde eres?" and the learner types "Soy de Rumanía". If it matches what the teacher expects, it appears in the learner's bubble and the conversation continues.

**Why this priority**: Writing is harder and more valuable than choosing, but the activity is already useful without it.

**Independent Test**: Publish a scene with one written reply; send a wrong reply, then the right one, and separately use the revealed answer after three wrong tries.

**Acceptance Scenarios**:

1. **Given** a line with a written reply, **When** the learner sends a text that matches an accepted reply, **Then** it appears in their bubble and the conversation continues.
2. **Given** the same line, **When** the text does not match, **Then** the learner is told it is not right, the text stays in the field to be corrected, and the character stays on the same line.
3. **Given** three wrong tries on the same line, **When** the learner chooses **Mostrar respuesta**, **Then** the first accepted reply appears in their bubble and the conversation continues.
4. **Given** an empty field, **When** the learner tries to send, **Then** nothing is sent and no try is counted.

---

### User Story 5 - Scenes written outside the builder (Priority: P3)

Scenes can also be written in the lesson-content files, or generated as JSON and imported, like the other activities, and then edited in the builder.

**Why this priority**: It speeds up writing many scenes and keeps pages with a scene editable from the lesson files. It needs the activity itself first.

**Independent Test**: Write a lesson page with a scene in a lesson file, load it, read it back and compare; then import a scene from JSON and complete it on the page.

**Acceptance Scenarios**:

1. **Given** a lesson file with a scene that uses options, written replies and an audio line, **When** it is loaded, **Then** the draft page has that scene, and it can be edited in the builder.
2. **Given** a page with a scene, finished or not, **When** it is read back into a lesson file, **Then** the file contains the whole scene, and loading it again changes nothing.
3. **Given** a valid scene in JSON, **When** the teacher imports it, **Then** they see a readable summary first, and the scene is added at the end of the draft page.
4. **Given** a scene with mistakes, such as an unknown character, **When** it is checked, **Then** each problem is reported with its place, and nothing is saved.

---

### Edge Cases

- **Reply given without listening**: the learner can reply to an audio line, or press **Continuar**, without playing it.
- **Moving on while a clip plays**: the clip stops when the next line appears.
- **Audio cannot be played**: the bubble shows that it failed and can be tried again; the learner can still reply.
- **Page muted**: audio lines follow the page's existing mute control.
- **Checking fails** (for example, no connection): the learner is told to try again, the scene stays on the same line, and no try is counted.
- **Double click or repeated sending**: a reply is sent once, and **Continuar** advances one line.
- **Last line expects no reply**: the scene ends as soon as that line appears; there is no **Continuar**.
- **Page reloaded or left**: the scene starts again from the first line.
- **Scene with no reply at all**: it is incomplete, because there is nothing to answer.
- **Long lines on a phone**: the bubble grows and wraps; it never covers the character's face, and nothing is cut off.
- **Reduced motion set on the device**: the character and bubbles change without animation.
- **Several scenes on a page**: each has its own independent conversation, also when they use the same character.
- **Same text in two options**: refused when saving, because the learner could not tell which one is right.

## Requirements *(mandatory)*

### Functional Requirements

**Scene and lines**

- **FR-001**: The teacher MUST be able to add a face-to-face scene to a lesson page as one more activity type, separate from the chat activity, with an optional instruction and an optional explanation.
- **FR-002**: A scene MUST have exactly one character, chosen from Paula, Martin and Chica. The character speaks every line, and their name is not editable.
- **FR-003**: A scene MUST have 1 to 10 lines in an order the teacher can change. Each line MUST be either text (up to 300 characters) or one audio clip, never both.
- **FR-004**: Each line MUST have one reply mode: **options**, **written** or **no reply**.
- **FR-005**: Lines and replies MUST be written inside the activity itself; the teacher does not have to create other page elements first.

**Replies**

- **FR-006**: An options reply MUST have exactly 3 different, non-empty options of up to 100 characters, exactly one of them right, shown in the order the teacher gave them.
- **FR-007**: A written reply MUST have 1 to 5 accepted replies of up to 100 characters.
- **FR-008**: Written replies MUST be compared exactly as in the chat activity: capitals and extra spaces are ignored, accents and punctuation count, and the open endings "…" (any continuation) and "{país}" (any country name in Spanish) work the same way.
- **FR-009**: A right reply MUST appear in the learner's own bubble, and the scene MUST continue with the character's next line.
- **FR-010**: A wrong reply MUST NOT advance the scene or appear as said. Tries are unlimited. A wrong option MUST be marked and no longer selectable; a wrong written text MUST stay editable.
- **FR-011**: After 3 wrong tries on the same written reply, the learner MUST be offered **Mostrar respuesta**, which gives the first accepted reply and continues the scene.
- **FR-012**: After a line without a reply that is not the last, the scene MUST wait until the learner presses **Continuar**.
- **FR-013**: The learner MUST NOT be shown later lines before reaching them. The page MUST NOT give visitors the right replies in advance, not even hidden in what it loads.

**Appearance**

- **FR-014**: The scene MUST show the chosen character large and facing the learner, with their name, using the look the character already has in the course's illustrations and one friendly expression throughout.
- **FR-015**: The character's bubble MUST visibly come from the character. The learner MUST NOT be drawn; their reply appears in a different bubble on the learner's side of the scene.
- **FR-016**: While the scene is in progress it MUST show only the current line and the learner's latest reply. When it ends, the whole conversation MUST be readable in order, with the speaker of each line identified.
- **FR-017**: The scene MUST look clearly different from the chat activity, with no phone, chat header or read ticks.
- **FR-018**: The scene MUST be usable on a phone without horizontal scrolling, and on slide pages.

**Audio**

- **FR-019**: Audio lines MUST use clips from the existing audio library, with its current formats, size limit, upload checks and protection against deleting clips in use. Replacing a recording MUST update the scenes that use it.
- **FR-020**: An audio line MUST only play when the learner activates it, MUST be replayable without limit while it is shown and after the scene ends, and MUST obey the page's mute control and its rule of one clip at a time.
- **FR-021**: While an audio line plays, the scene MUST show that the character is speaking. It MUST NOT show the clip's library name or a transcript to learners, either during the scene or after it ends.

**Completion and publishing**

- **FR-022**: The activity MUST be completed when the last line has been reached and every reply has been given, including replies given through **Mostrar respuesta**. The explanation MUST appear only then.
- **FR-023**: Completion MUST count towards moving on to the next page exactly as with the other activities. Replies and tries MUST NOT be stored.
- **FR-024**: The activity MUST follow the existing rules for draft, preview, publish and discard, and for where the chat activity may be placed (not inside groups, not on theory lessons).
- **FR-025**: The teacher MUST be able to save an unfinished scene. It MUST be hidden from visitors until every line has content, every reply is complete, and at least one line expects a reply. The builder MUST say what is missing.
- **FR-026**: The builder MUST let the teacher try the scene, including its audio, and start it again.
- **FR-027**: Signed-out visitors MUST be able to do the activity wherever they can do the other activities.

**Lesson files and import**

- **FR-028**: Lesson-content files MUST support every part of a scene, including the character and audio lines chosen by clip name, for checking, loading, reading back and exporting to production.
- **FR-029**: The JSON import MUST support scenes with text lines and all three reply modes, with the same checks, summary and all-or-nothing behaviour as the other activities. It MUST NOT include audio; the teacher can change a line to audio afterwards in the builder.
- **FR-030**: The instructions the teacher copies for generating an import, and the lesson-writing guide, MUST describe the scene with an example and say when to use it instead of a chat.
- **FR-031**: The limits and rules of FR-002 to FR-008 MUST be the same in the builder, the lesson files and the import.

**Accessibility**

- **FR-032**: Choosing, writing, sending, continuing and playing MUST all work with only a keyboard, and focus MUST NOT be lost when the line changes.
- **FR-033**: New lines and right or wrong feedback MUST be announced to assistive technologies, with the speaker identified. Right and wrong, and that the character is speaking, MUST NOT be shown by colour alone.

### Key Entities

- **Face-to-face scene**: an activity on a lesson page. It has an instruction, one character, an ordered list of lines and an explanation.
- **Character**: one of a fixed set of three (Paula, Martin, Chica), each with a name and a drawing. It is not created or edited by the teacher.
- **Line**: one step of the conversation. It has text or an audio clip, and a reply mode.
- **Expected reply**: what the learner must answer to a line. It is either three options with one right, or a list of accepted texts.
- **Audio clip** (existing): a recording in the shared library, reusable by many activities.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teacher who has already made a chat activity can create and publish a scene with 4 lines and 4 replies in under 5 minutes, without help.
- **SC-002**: At least 90% of learners who start a scene can complete it without asking how the activity works.
- **SC-003**: After a reply is sent, the learner sees whether it was right within 1 second on a typical connection.
- **SC-004**: In 100% of cases, a wrong reply leaves the scene on the same line, and no line is replaced without an action by the learner.
- **SC-005**: A learner can never find a right reply by inspecting the page before answering.
- **SC-006**: The whole activity can be completed with only a keyboard, and on a phone 360 pixels wide without horizontal scrolling.
- **SC-007**: Existing pages and activities, including chats, look and behave exactly as before.
- **SC-008**: A page with a scene can be read back into a lesson file and loaded again with no difference in the scene.

## Assumptions

- "Activity" means an activity on **lesson pages**. Homework, quizzes, the placement test and games are out of scope.
- Each scene has **one character** (confirmed). Scenes where two characters talk, or where the character changes halfway, are out of scope.
- Chica is the course's grey cat, not a person. She speaks to the learner like the other two.
- "Text-bubbles or audio" means each line is one or the other, as in the chat activity, so an audio line has no transcript, not even at the end.
- Characters appear as the course's existing drawings, not as photos or video. Each has one friendly expression; choosing moods, gestures or a background (café, street…) is out of scope for this version.
- Voices come only from recorded or uploaded clips. Generated speech and recording the learner's voice are out of scope.
- The conversation is linear: a wrong option never leads to a different branch, and there are no automatic or AI-generated replies.
- Turning an existing chat into a scene, or the other way round, is out of scope.
- The feature depends on the chat activity, including its open endings for written replies, and on the existing audio library, mute control, page progress, draft/publish, lesson-content files and JSON import.
