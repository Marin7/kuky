# Research: Face-to-Face Scene Activity

No open clarifications remained in the spec. These are the design decisions, based on the existing chat activity (spec 098).

## R1. A block type of its own, sharing the chat's rules

**Decision**: a new block type `SCENE`. Its content is a chat's content with `character` in place of `contact`; `messages` keeps its name and shape. The code for messages, replies, segments, checking and clips is shared, not copied.

**Rationale**: the two activities differ in who speaks and how it looks, not in how a conversation works. Keeping `messages` means the clip queries, normalization, segments and answer matching work on both types as they are.

**Alternatives considered**:

- A `style` field on `CHAT`. Fewer places to touch, but `contact` and `character` would each be meaningless in one of the styles, and the spec asks for a separate activity (FR-001).
- A copy of the chat code. Rejected: two sets of rules that must stay identical, each already mirrored in Java and TypeScript.

**Naming**: the spec's "line" is a `message` in code and data, so shared code has one word for it.

## R2. How the shared code is split

**Decision**: in Java, `ChatContent` keeps the message rules and gains `normalizeMessages` and `messageProblems`. A small `SceneContent` adds the character, `problems` and `publicView`. `PageBlockService` treats both types as conversations and picks the right completeness rule in one place. In TypeScript, `chatActivity.ts` gains `messageProblems`, and `chatActions` accepts the content of either type.

**Rationale**: `ChatContent.isPlayable` requires a contact, which a scene does not have. That is the only rule that differs when checking a reply.

## R3. The character is stored by name

**Decision**: `character` is `"Paula"`, `"Martin"` or `"Chica"`, in the database, lesson files and import alike. A new scene starts with Paula selected. Any other value is refused when saving.

**Rationale**: the set is fixed and the names are the same in every language, so a separate code would only add a mapping. With a default there is no "character missing" state to explain in the builder.

## R4. The drawings

**Decision**: three SVG files in `front-end/src/assets/characters/`, written by a small script, `content/art/characters.mjs`, from the same `kit.mjs` that draws the lesson pictures. The files are committed.

**Rationale**: FR-014 asks for the look the characters already have. `kit.mjs` has them as pure functions. The app gets plain images and no dependency on `content/`, and the script can be run again if a character is redrawn.

**Alternatives considered**: lesson library images, which the teacher could rename or delete; copying the SVG code into React components, which would drift from the kit.

## R5. Showing that the character is speaking

**Decision**: while the clip plays, the sound wave in the bubble moves, the bubble shows "Hablando…" and the drawing sways slightly. With reduced motion only the text and icon change.

**Rationale**: FR-021 and FR-033 need a sign that is neither colour nor motion alone. An image file cannot move its mouth, and lip movement would need new artwork for each character.

## R6. Continuar needs no request

**Decision**: the server keeps sending segments, up to and including the next line with a reply. The page shows the first line of a segment and keeps the rest in the existing `queue`; **Continuar** moves the next one onto the screen.

**Rationale**: every line in a segment comes after the last answered reply, so none can give an answer away, and the right replies are never included (FR-013). It works like the chat, where the queue is emptied by a timer.

**Consequence**: a learner who inspects the network can read the lines up to the next question early. This breaks nothing in SC-005, which protects right replies. **Continuar** cannot fail, so the spec only covers a failed check.

**Alternatives considered**: one request per **Continuar**. It would add a third kind of request and a way to fail, and protect nothing.

## R7. One hook, two paces

**Decision**: `useChat(actions, { paced: true })` for scenes. When paced, only the first line of the opening or of a new segment is shown at once, no timer runs, and `goOn()` shows the next. `current`, `done`, tries, failures and the double-click guard are shared.

**Rationale**: the state is identical; only what empties the queue differs. The chat calls the hook as today, so its behaviour cannot change (SC-007).

**Double click**: a `busy` flag does not protect **Continuar**, which has no request. The button ignores clicks whose `event.detail` is above 1, so a double click advances one line.

## R8. Current exchange and full conversation

**Decision**: `shown` keeps the whole conversation, as in the chat. The scene draws only its last character line and last learner reply. When `done`, the full list appears where the reply area was, with a maximum height and its own scrolling.

**Rationale**: FR-016 with no extra state. Using the space of the reply area keeps the height steady, which matters on slides: they shrink as a whole when the content grows.

## R9. Clips

**Decision**: reuse `useBlockAudio` with the key `<blockId>:<step>`. When a line changes, the scene stops the page's clip if its key belongs to this block. Everywhere the clip queries test for `CHAT`, they test for both types.

**Rationale**: a line that disappears while it speaks must go silent, but a clip from another block should not be cut. The clip protection has no foreign key, so a query that misses scenes would allow deleting a clip in use; that is the main risk to data.

## R10. Announcing a line that replaces another

**Decision**: the character's bubble is a polite live region read as a whole, starting with the hidden speaker name. The conversation list at the end is a plain list, not a log.

**Rationale**: the chat's `role="log"` announces additions, but here the content is replaced. Announcing the list at the end would repeat everything.

## R11. Builder

**Decision**: move the fields the two editors share (instruction, messages, explanation, saving) from `ChatEditor` into `ConversationEditor`, which receives the speaker field. `ChatEditor` and the new `SceneEditor` become thin. `ChatMessageEditor` is reused as it is. `ChatBlockCard` and `ChatPreview` take the parts that differ as props.

**Rationale**: a second copy of a 190-line editor would have to follow every later change.

## R12. Lesson files and import

**Decision**: `scene({character, messages})` and import kind `SCENE`, with exactly the message fields of the chat. See [contracts/authoring-formats.md](contracts/authoring-formats.md). An incomplete scene is a warning in lesson files and an error in the import, as for the chat.
