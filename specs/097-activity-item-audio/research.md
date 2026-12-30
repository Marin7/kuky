# Research: Audio on Activity Items

Everything below comes from reading the current code (feature 081 and the activity features built on it). No open unknowns remain.

## R1. Where an item's clip is stored

**Decision**: Reuse the existing `audio_id` column on `lesson_page_blocks` and `lesson_page_published_blocks`. Migration `V72` widens the draft table's `lesson_page_blocks_audio_type_check` to `BUTTON, FLIP_CARD, TEXT, IMAGE, TEXT_INPUT`.

**Rationale**: The column is already in `BLOCK_COLUMNS` (publish and discard copy it), has an `ON DELETE RESTRICT` key, and `LessonAudioRepository` counts usage by `audio_id` regardless of block type. FR-013, FR-014 and FR-015 therefore need no new code. The clip belongs to the block, not to the activity.

**Alternatives considered**: a clip per link inside the activity's JSON (lost on unlinking, no foreign key, eight formats to change); a separate audio block type (not attached to an item).

## R2. How the clip travels in requests and responses

**Decision**: Same as buttons: `audioId` inside `content` on write; `audioId` + `audioVersion` inside `content` on read. `BlockAudio.accepts` gains the three types and `PageBlock.viewContent()` adds the fields for them. No new endpoint or error code.

**Rationale**: `create`, `update`, `requireAudio` and `setAudio` in `PageBlockService` are already driven by `BlockAudio.accepts`. The normalizers (`RichTextDocument`, image, `TextInputContent`) rebuild content from a whitelist, so the key never reaches the JSONB.

**Consequence**: a save without `audioId` removes the clip, as for buttons. Every front-end save of these types must send it.

## R3. The sound icon is a sibling of the item, never inside it

**Decision**: A wrapper, `ItemWithAudio`, lays out the item and an `ItemAudioButton` side by side. The button sits outside the element that is clickable or draggable.

**Rationale**:
- Text and picture items are `role="button"` elements. A button nested in one is invalid for assistive technologies.
- The drag listeners sit on the item's own element, so a sibling cannot start a drag (all three drag contexts use `PointerSensor`).
- The icon stays usable when the item is locked or disabled (FR-008).
- It cannot cover the item's text.

**Exception**: a placed classify item is inside a category frame that is itself clickable, so the icon stops propagation of click and key events.

**Alternatives considered**: an icon overlaid on the item's corner (collides with the result and position badges at the corners, can cover text, needs event suppression everywhere).

## R4. Buttons: icon in activities, click-to-play elsewhere

**Decision**: "In an activity" means the block carries `activityId`. Such buttons are wrapped in `ItemWithAudio`, and their `ButtonBlockView` gets no `blockId`, which already turns off its own audio. Buttons without `activityId`, and flip cards, are unchanged.

**Rationale**: `ButtonBlockView` only plays when it has a `blockId`, so no new prop is needed. Public data tags blocks only for playable activities, so a button of an unfinished activity stays an ordinary click-to-play button.

## R5. Playback

**Decision**: Reuse `PageAudioProvider` and `useBlockAudio` as they are. The icon calls `toggle`, keyed by block id.

**Rationale**: It already gives one clip at a time, play/stop, mute, failure hint and stop on leaving. Keying by block id means a clip keeps playing, and its icon keeps showing it, while a sort or classify item moves.

`pageHasAudio` must count the new types so the mute control appears (FR-010).

## R6. Items that look the same but sound different

**Decision**: Append the clip to the identity key: `SortContent.itemKey` (Java) and `sortItemKey` (TypeScript) add `|audio:<audioId>` when the block has a clip. Keys of items without audio do not change.

**Rationale**: This key is the only place activities treat items as interchangeable: sort, and the classify rule against identical items in different categories. Matching, find-the-errors, drag-and-drop and choice compare block ids.

**Side effect, intended**: buttons with the same label and different clips also become distinct in sort activities.

## R7. Accessible name

**Decision**: The icon's label is "Escuchar: {item}" / "Detener: {item}", where `{item}` is what learners already see: the text (shortened to 60 characters), button label, text box label or picture description, else a generic "elemento". The clip's library name is never sent to visitors, and must not be added.

## R8. Lesson content tool

**Decision**: Extend `content/lib/compile.mjs` to accept `audio` on text, picture and box, and `content/lib/decompile.mjs` to write it. A plain-string text with a clip is written as `text(…, { audio })`. Update the `lesson-content` skill's block table.

**Rationale**: The tool saves a page by deleting its blocks and inserting them from the lesson file. Today `compile` rejects audio on these types and `decompile` omits it, so pulling and saving a page would silently remove clips the teacher added.

## R9. Activity import

**Decision**: No change. Imported activities have no audio (spec assumption).

## R10. Testing

**Decision**: Extend the back-end unit and integration tests. The front-end has no unit-test runner, so it is checked with lint, build and the browser scenarios in [quickstart.md](quickstart.md).
