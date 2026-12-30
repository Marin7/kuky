# Feature Specification: Chat Conversation Activity

**Feature Branch**: `098-chat-conversation-activity`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Create a new type of activity which simulates a Whatsapp conversation. Basically, there will be a message displayed and the student will have to pick a response. Either from a list of 3 options, or a free text (but it must match exactly what the teacher expects). Also, allow for audio messages instead of displayed text."

## Overview

A new activity for lesson pages that looks and behaves like a phone chat. A contact writes to the learner, the learner replies, and the conversation moves on. It practises what learners will actually do in Spanish: read or listen to a message and answer it.

The teacher writes the conversation as a list of **messages from the contact**. After each message she decides what the learner does:

- **Choose a reply** from 3 options, one of them right.
- **Write a reply**, which must match what she expects.
- **Nothing**: the contact simply sends the next message, or the conversation ends.

Each contact message is either text or an audio message.

## Clarifications

### Session 2026-12-30

- Q: Must capital letters match in written replies? → A: No. Capitals are ignored; accents and punctuation count.
- Q: Where can chat activities be created in this version? → A: In the page builder, in the `content/` lesson files, and through the **Importar actividad** JSON import.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Learner replies by choosing an option (Priority: P1)

A learner opens a lesson page and sees a chat with a message from "Lucía": "¡Hola! ¿Cómo te llamas?". Below it are three replies. The learner picks the right one; it appears in the chat as their own message and Lucía's next message arrives. This continues until the conversation ends.

**Why this priority**: This is the core of the activity. With text messages and options alone it is already a complete exercise.

**Independent Test**: Publish a page with a three-message conversation using options, and complete it, choosing a wrong reply once along the way.

**Acceptance Scenarios**:

1. **Given** a conversation, **When** the page is shown, **Then** the learner sees the contact's name and first message, and its three replies, but no later message.
2. **Given** a message with three options, **When** the learner picks the right one, **Then** it appears as the learner's message and the contact's next message follows.
3. **Given** a message with three options, **When** the learner picks a wrong one, **Then** it is marked wrong and can no longer be picked, the conversation does not advance, and the learner can choose again.
4. **Given** a message that expects no reply, **When** it is shown, **Then** the next message follows without any action from the learner.
5. **Given** the last reply has been given, **When** any closing messages have been shown, **Then** the activity is marked as completed, the explanation (if any) appears, and the whole conversation stays readable.

---

### User Story 2 - Teacher creates a conversation (Priority: P1)

While editing a lesson page, Paula adds a chat activity. She enters the contact's name, writes the messages in order, and sets the reply for each one. She tries the conversation in the builder and publishes the page.

**Why this priority**: Learners have nothing to do until the teacher can write conversations. Stories 1 and 2 together are the minimum useful feature.

**Independent Test**: Create a conversation with option replies, try it in the builder, reorder two messages, save, reopen, publish, and see it on the public page.

**Acceptance Scenarios**:

1. **Given** the page builder, **When** the teacher adds a chat activity, **Then** she can enter an instruction, the contact's name, the messages and an explanation.
2. **Given** the editor, **When** she adds, edits, reorders or removes a message, **Then** the reply set for it stays with it.
3. **Given** a message with options, **When** she fills it in, **Then** she enters exactly three different replies and marks exactly one as right.
4. **Given** an incomplete conversation, **When** she views it in the builder, **Then** it says what is missing, and visitors do not see the activity.
5. **Given** a complete conversation, **When** she tries it in the builder, **Then** it behaves as it will for learners.
6. **Given** a published conversation, **When** she edits it, **Then** learners keep seeing the published version until she publishes again.

---

### User Story 3 - Learner writes the reply (Priority: P2)

Lucía asks "¿De dónde eres?" and the learner sees a text field, as in a real chat. They type "Soy de Rumanía" and send it. If it matches what Paula expects, it becomes their message and the conversation continues.

**Why this priority**: Writing is a harder and more valuable exercise than choosing, but the activity is already useful without it.

**Independent Test**: Publish a conversation with one written reply; send a wrong reply, then the right one, and separately use the revealed answer after three wrong tries.

**Acceptance Scenarios**:

1. **Given** a message with a written reply, **When** the learner sends a text that matches an expected reply, **Then** it appears as their message and the conversation continues.
2. **Given** the same message, **When** the text does not match, **Then** the learner is told it is not right, the text stays in the field to be corrected, and the conversation does not advance.
3. **Given** three wrong tries on the same message, **When** the learner chooses **Mostrar respuesta**, **Then** the expected reply appears as their message and the conversation continues.
4. **Given** an empty field, **When** the learner tries to send, **Then** nothing is sent and no try is counted.
5. **Given** the editor, **When** the teacher sets a written reply, **Then** she can enter one or more accepted replies; the first is the one shown by **Mostrar respuesta**.

---

### User Story 4 - Contact sends an audio message (Priority: P2)

Instead of text, Lucía sends a voice message. The learner sees an audio bubble with a play button, listens as many times as they want, and replies.

**Why this priority**: It turns the activity into a listening exercise. It builds on the conversation working with text.

**Independent Test**: Publish a conversation whose first message is audio, play it twice, stop it once, and reply.

**Acceptance Scenarios**:

1. **Given** the editor, **When** the teacher sets a message to audio, **Then** she picks or uploads a clip in the existing audio library, and the message has a clip instead of text.
2. **Given** an audio message, **When** it is shown, **Then** the learner sees an audio bubble with a play control, no transcript, and nothing that names the clip.
3. **Given** an audio message, **When** the learner plays it, **Then** it starts from the beginning; activating it again while it plays stops it.
4. **Given** an audio message already answered, **When** the learner plays it again, **Then** it still plays.
5. **Given** a clip used in a draft or published conversation, **When** the teacher tries to delete it from the library, **Then** the deletion is refused and the message names where it is used.

---

### User Story 5 - Conversations written outside the builder (Priority: P3)

Lessons are often written as lesson-content files, and single activities can be generated as JSON and imported. Chat conversations can be written both ways, like the other activities, and then edited in the builder.

**Why this priority**: It speeds up writing many conversations, and keeps pages with a chat editable from the lesson files. It needs the activity itself to exist first.

**Independent Test**: Write a lesson page with a chat in a lesson file, load it, read it back to a file and compare; then import a chat from JSON and complete it on the page.

**Acceptance Scenarios**:

1. **Given** a lesson file with a chat that uses options, written replies and an audio message, **When** it is loaded, **Then** the draft page has that conversation, and it can be edited in the builder.
2. **Given** a page with a chat, finished or not, **When** it is read back into a lesson file, **Then** the file contains the whole conversation, and loading it again changes nothing.
3. **Given** a valid chat in JSON, **When** the teacher imports it, **Then** she sees a readable summary first, and the conversation is added at the end of the draft page.
4. **Given** a chat with mistakes in a lesson file or in JSON, **When** it is checked, **Then** each problem is reported with its place, and nothing is saved.

---

### Edge Cases

- **Reply not required to listen**: the learner can reply to an audio message without playing it.
- **Audio cannot be played**: the bubble shows that it failed and can be tried again; the learner can still reply.
- **Page muted**: audio messages follow the page's existing mute control.
- **Checking fails** (for example, no connection): the learner is told to try again, the conversation stays where it is, and no try is counted.
- **Double click or repeated sending**: a reply is sent once.
- **Page reloaded or left**: the conversation starts again from the first message, as with the other activities.
- **Several contact messages in a row**: they appear one after another, in order. With reduced motion set on the device, they appear without animation.
- **Conversation with no reply at all**: it is incomplete, because there is nothing to answer.
- **Long messages or replies**: they wrap inside their bubble, and nothing is cut off on a phone.
- **New message arrives below the visible area**: it is brought into view inside the chat without making the rest of the page jump.
- **Several chat activities on a page**: each has its own independent conversation.
- **Same text in two options**: refused when saving, because the learner could not tell which one is right.

## Requirements *(mandatory)*

### Functional Requirements

**Conversation**

- **FR-001**: The teacher MUST be able to add a chat activity to a lesson page as one more activity type, with an optional instruction and an optional explanation, following the same limits as the other activities.
- **FR-002**: A conversation MUST have a contact name (up to 40 characters) and 1 to 10 contact messages in an order the teacher can change.
- **FR-003**: Each contact message MUST be either text (up to 300 characters) or one audio clip, never both.
- **FR-004**: Each contact message MUST have one reply mode: **options**, **written** or **no reply**.
- **FR-005**: All messages and replies MUST be written inside the activity itself; the teacher does not have to create other page elements first.

**Replies**

- **FR-006**: An options reply MUST have exactly 3 different, non-empty options of up to 100 characters, exactly one of them right. They MUST be shown in the order the teacher gave them.
- **FR-007**: A written reply MUST have 1 to 5 accepted replies of up to 100 characters.
- **FR-008**: A written reply MUST be right only if the whole text matches an accepted reply. Capital letters, spaces at the start and end, and repeated spaces are ignored; accents and punctuation always count. For example, "soy de rumanía" matches "Soy de Rumanía", but "Soy de Rumania" does not. Exception (added at the user's request): an accepted reply ending in "…" or "..." matches any text that starts with it and goes on with at least one letter, so "Me llamo…" accepts "Me llamo Ana" but not "Me llamo". One ending in "{país}" matches that start and any country name in Spanish: "Soy de {país}" accepts "Soy de España" and "Soy del Perú", but not a city or a region.
- **FR-009**: A right reply MUST appear as the learner's message, and the conversation MUST continue with the next contact message.
- **FR-010**: A wrong reply MUST NOT advance the conversation or appear as a sent message. Tries are unlimited. A wrong option MUST be marked and no longer selectable; a wrong written text MUST stay editable.
- **FR-011**: After 3 wrong tries on the same written reply, the learner MUST be offered **Mostrar respuesta**, which sends the first accepted reply and continues the conversation.
- **FR-012**: The learner MUST NOT be shown later messages before reaching them. The page MUST NOT give visitors the right replies in advance, not even hidden in what it loads.

**Appearance**

- **FR-013**: The activity MUST look like a phone chat: a header with the contact's name, contact messages on one side, the learner's on the other in a different style, and the reply area at the bottom.
- **FR-014**: The activity MUST NOT use WhatsApp's name, logo or other brand assets.
- **FR-015**: The chat MUST be usable on a phone without horizontal scrolling, and on slide pages.

**Audio**

- **FR-016**: Audio messages MUST use clips from the existing audio library, with its current formats, size limit, upload checks and protection against deleting clips in use. Replacing a recording MUST update the conversations that use it.
- **FR-017**: An audio message MUST only play when the learner activates it, MUST be replayable without limit, including after the conversation ends, and MUST obey the page's mute control and its rule of one clip at a time.
- **FR-018**: An audio message MUST NOT show the clip's library name to learners.

**Completion and publishing**

- **FR-019**: The activity MUST be completed when the last contact message has been reached and every reply has been given, including replies given through **Mostrar respuesta**. The explanation MUST appear only then.
- **FR-020**: Completion MUST count towards moving on to the next page exactly as with the other activities. Replies and tries MUST NOT be stored.
- **FR-021**: The activity MUST follow the existing rules for draft, preview, publish and discard, and for where activities may be placed (not inside groups, not on theory lessons).
- **FR-022**: The teacher MUST be able to save an unfinished conversation. It MUST be hidden from visitors until every message has content, every reply is complete, and at least one message expects a reply. The builder MUST say what is missing.
- **FR-023**: The builder MUST let the teacher try the conversation, including its audio, and start it again.
- **FR-024**: Signed-out visitors MUST be able to do the activity wherever they can do the other activities.

**Lesson files and import**

- **FR-026**: Lesson-content files MUST support every part of a chat activity, including audio messages chosen by clip name, for checking, loading, reading back and exporting to production.
- **FR-027**: The JSON import MUST support chat activities with text messages and both kinds of reply, with the same checks, summary and all-or-nothing behaviour as the other activities. As with the other activities, it MUST NOT include audio; the teacher can change a message to audio afterwards in the builder.
- **FR-028**: The instructions the teacher copies for generating an import, and the lesson-writing guide, MUST describe the chat activity with an example.
- **FR-029**: The limits and rules of FR-002 to FR-008 MUST be the same in the builder, the lesson files and the import.

**Accessibility**

- **FR-025**: Choosing, writing, sending and playing MUST all work with only a keyboard. New messages and right or wrong feedback MUST be announced to assistive technologies, with the sender of each message identified. Right and wrong MUST NOT be shown by colour alone.

### Key Entities

- **Chat activity**: an activity on a lesson page. It has an instruction, a contact name, an ordered list of contact messages and an explanation.
- **Contact message**: one step of the conversation. It has text or an audio clip, and a reply mode.
- **Expected reply**: what the learner must answer to a contact message. It is either three options with one right, or a list of accepted texts.
- **Audio clip** (existing): a recording in the shared library, reusable by many messages and items.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The teacher can create and publish a conversation with 4 messages and 4 replies in under 5 minutes, without help.
- **SC-002**: At least 90% of learners who start a conversation can complete it without asking how the activity works.
- **SC-003**: After a reply is sent, the learner sees whether it was right within 1 second on a typical connection.
- **SC-004**: In 100% of cases, a wrong reply leaves the conversation at the same message.
- **SC-005**: A learner can never find a right reply by inspecting the page before answering.
- **SC-006**: The whole activity can be completed with only a keyboard, and on a phone 360 pixels wide without horizontal scrolling.
- **SC-007**: Existing pages and activities look and behave exactly as before.
- **SC-008**: A page with a chat can be read back into a lesson file and loaded again with no difference in the conversation.

## Assumptions

- "Activity" means an activity on **lesson pages**, like the existing question, matching or sort activities. Homework, quizzes, the placement test and games are out of scope.
- "Simulates a conversation" means several messages in a row, not a single question. A one-message conversation is also valid.
- Only the contact sends audio. The learner's options are text, and learners cannot record audio.
- The conversation is linear: a wrong option never leads to a different branch, and there is one contact, with no group chats.
- The contact has a name but no photo; the header shows a neutral avatar.
- Pictures, stickers, message times and automatic or AI-generated replies are out of scope. Emoji can be typed in any text. Replies carry decorative read ticks and the header shows "en línea" / "escribiendo…" (added at the user's request); neither means anything was sent to a real person.
- Audio messages have no transcript in this version, because it would give away the listening exercise.
- The feature depends on the existing audio library, mute control, page progress, draft/publish, lesson-content files and JSON import features.
