# Research: Chat Conversation Activity

No open clarifications remained in the spec. These are the design decisions, based on the existing code.

## R1. The activity owns its content

**Decision**: a new top-level, childless block type `CHAT` whose `content` holds the whole conversation. It links no other blocks.

**Rationale**: FR-005 asks for it, and a conversation has no pieces a teacher would place around the page. It also removes most of the wiring other activities need: no `BlockLinks` role, no `requireLinks`, no clean-up when blocks are deleted, no page-level provider.

**Alternatives considered**: linking `TEXT`, `BUTTON` and `TEXT_INPUT` blocks like the other activities. Rejected: up to 50 blocks for one chat, and the blocks would show outside it.

## R2. The server hands out the conversation piece by piece

**Decision**: the public page contains only the **opening**: the contact's messages up to and including the first one that expects a reply. A right `check`, or a `reveal`, returns the next piece.

**Rationale**: FR-012 and SC-005. A later message often gives the answer away ("¡Encantada, Ana!"), so hiding it with CSS or in the page's data is not enough. Requests stay stateless: each names its step, and getting the piece after step N needs the right answer to step N.

**Alternatives considered**: sending everything except the right replies and hiding later messages in the page. Simpler, but breaks SC-005.

## R3. A step is identified by its position

**Decision**: `step` is the 0-based position of the message in the published conversation.

**Rationale**: no generated ids to keep stable through the builder, lesson files, import and export. If a page is republished while a learner is mid-conversation, a step that no longer expects a reply answers 404 and the page shows the existing "activity changed" message.

**Known limit**: if the republished conversation still has a reply at that position, the learner's answer is checked against the new one. Reloading fixes it. Accepted as rare and harmless.

## R4. Existing endpoints, new fields

**Decision**: extend `POST /lesson-page-blocks/{id}/check` and `/reveal`. Check takes `step` with `option` or `answer`; reveal takes an optional body with `step`. Both responses gain `next`.

**Rationale**: every activity uses these two public endpoints, already open to signed-out visitors. Existing callers send no reveal body, so it must stay optional.

**Alternatives considered**: dedicated chat endpoints. Rejected: new security rules and a second way to check activities.

## R5. Several clips in one block

**Decision**: each audio message stores its `audioId` inside `content`. The library's usage queries also search chat content (JSONB containment) in the draft and published tables. Saving a chat locks its clips `FOR KEY SHARE`; deleting a clip first locks it `FOR UPDATE`, then checks its uses.

**Rationale**: `audio_id` is one column per block, but a chat can have 10 clips. Publish, discard and export copy `content` already, so they need no change to carry the ids. The locks replace the protection a foreign key gives: whichever of "use" and "delete" comes second sees the first one's result.

**Alternatives considered**:

- Link tables with foreign keys, one for draft and one for published. The strongest guarantee, but publish, discard, lesson files and export would all have to copy them too.
- A `uuid[]` column. No foreign key either, and it duplicates what `content` says.

**Consequence**: `content/lib/export.mjs` finds clips through `audio_id` only, so it must also collect them from chat content. Otherwise production would get chats with missing audio.

## R6. Clip versions

**Decision**: the block query adds a map of clip id to version for `CHAT` blocks. Views add `audioVersion` to each audio message; it is never stored.

**Rationale**: clip URLs are cached forever and carry the version, so replacing a recording must change the URL everywhere (FR-016).

## R7. Matching written replies

**Decision**: reuse `FillAnswerContent.matchKey` and `normalizeAnswer`.

**Rationale**: trim, collapse spaces, ignore case, keep accents and punctuation is exactly FR-008.

Options are compared **exactly** after trimming when checking for duplicates, because options that differ only in a capital letter can be a valid exercise.

## R8. Unfinished conversations

**Decision**: saving enforces shape and limits. Completeness is a separate list of problems (`ChatContent.problems`, mirrored by `chatProblems`), as in the classify activity. A chat with problems is left out of the public page, and `check` and `reveal` answer 404.

**Lesson files**: an incomplete chat is a **warning**, not an error as for other activities, because the spec requires unfinished chats to survive a round trip. Broken limits are still errors.

**JSON import**: an incomplete chat is refused, like every other kind.

## R9. The mute control

**Decision**: the public content carries `hasAudio`, true when any message of the conversation has a clip. `pageHasAudio` reads it.

**Rationale**: the opening may have no audio while a later message does, and the control must not appear midway. The flag reveals nothing about answers.

## R10. Playing audio messages

**Decision**: use `useBlockAudio` with the key `<blockId>:<step>`.

**Rationale**: it already provides one clip at a time, stop on second click, mute, failure state and stopping on leaving the page.

## R11. State, completion and page buttons

**Decision**: a `useChat` hook inside the block view holds the state. It reports completion with `useReportActivityDone`, and does not register with the page-level **Comprobar**.

**Rationale**: only the chat uses its state. Each reply is checked when sent, as in matching, so there is nothing to check in bulk. **Continuar** still waits for it through `ACTIVITY_BLOCK_TYPES`.

## R12. Lesson files and import formats

**Decision**: both name the right option by its **text**, not its position. See [contracts/authoring-formats.md](contracts/authoring-formats.md).

**Rationale**: positions are easy to get wrong when a person or Claude writes them, and a wrong one would still be valid. A text that matches no option is caught.
