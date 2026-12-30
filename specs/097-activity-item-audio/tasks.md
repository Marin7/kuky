# Tasks: Audio on Activity Items

**Input**: Design documents from `specs/097-activity-item-audio/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md)

**Tests**: Back-end tests are included because the plan calls for them (research R10) and two existing tests assert the old rule. The front-end has no unit-test runner; it is checked in the browser with the scenarios in [quickstart.md](quickstart.md).

**Organization**: Grouped by user story. `[P]` = different files and no dependency on an unfinished task.

**Path shorthand**: `BE` = `back-end/src/main/java/com/kuky/backend/lessons`, `BT` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`.

## Phase 1: Setup

- [X] T001 Confirm the baseline before changing anything: `./gradlew test` in `back-end/` passes with the integration tests actually run (`kuky_test` reachable, not skipped), and `npm run lint` and `npm run build` pass in `front-end/`. Note any failure that already exists

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: The API accepts and returns clips on the three new types, and the front-end understands them.

- [X] T002 Create `back-end/src/main/resources/db/migration/V72__activity_item_audio.sql`: drop `lesson_page_blocks_audio_type_check` on `lesson_page_blocks` and add it again allowing `BUTTON`, `FLIP_CARD`, `TEXT`, `IMAGE`, `TEXT_INPUT`. First check that 72 is still the next free version
- [X] T003 [P] In `BE/service/BlockAudio.java`, make `accepts` return true for `TEXT`, `IMAGE` and `TEXT_INPUT` too, and update the Javadoc
- [X] T004 [P] In `BE/model/PageBlock.java`, make `viewContent()` add `audioId` and `audioVersion` to `TEXT`, `TEXT_INPUT` and `IMAGE` through `withAudio` (for `IMAGE`, on the node that is built, also when `imageId` is null), without modifying the stored `content`. Update the Javadoc
- [X] T005 [P] In `BE/service/SortContent.java`, make `itemKey` append `|audio:<audioId>` for `BUTTON`, `TEXT` and `IMAGE` when the block has a clip; keys without a clip stay as they are
- [X] T006 [P] Update `BT/BlockAudioTest.java`: the five types accept audio; `GROUP`, `ACTIVITY` and `MATCHING` do not
- [X] T007 [P] Extend `BT/PageBlockPublicContentTest.java`: audio fields present on the three types with a clip, absent without one, stored content unchanged
- [X] T008 [P] Extend `BT/SortContentTest.java` and `BT/ClassifyContentTest.java`: same look and same clip gives equal keys; different clips, or one without, give different keys; same-looking items with different clips make a sort playable and may sit in different classify categories
- [X] T009 Extend `BT/BlockAudioIntegrationTest.java`: rewrite `otherBlockTypesIgnoreTheKey` to use a type that still ignores the key (`GROUP`). For text, picture and text box cover attach, read back, change, remove by omission, unknown clip 404, malformed id 422. Also cover: publish and discard carry the clip; linking, unlinking and moving a block keep it; deleting a clip used by a text gives `409 LESSON_AUDIO_IN_USE`; a text without visible text but with a clip is still refused
- [X] T010 Extend `BT/SortBlockIntegrationTest.java`: a published sort of texts with the same words and different clips accepts only the right order. Then run `./gradlew test` in `back-end/` and fix any failure
- [X] T011 In `FE/lib/pageBlocks.ts`, add a shared type for the optional `audioId` and `audioVersion` and use it on the content of `TextBlock`, `ImageBlockContent` and `TextInputBlockContent` (reuse it for buttons and flip cards). Let `createTextBlock` and `updateBlock` take an optional `audioId` sent inside `content`, and let `updateImageBlock` content include `audioId`
- [X] T012 [P] In `FE/lib/sortActivity.ts`, make `sortItemKey` append the same suffix as T005
- [X] T013 [P] In `FE/lib/pageAudio.ts`, make `pageHasAudio` count `TEXT`, `IMAGE` and `TEXT_INPUT`, at top level and inside groups (after T011)

**Checkpoint**: clips can be attached through the API to every item type, and all back-end tests pass.

---

## Phase 3: User Story 1 - Learner listens to an activity item (Priority: P1)

**Goal**: Texts, pictures and text boxes with audio show a sound icon that plays or stops the clip and never touches the activity.

**Independent Test**: Attach clips through the API (T009 shows the requests), publish a matching activity with audio texts, play each icon, confirm nothing is selected, then complete the activity.

- [X] T014 [P] [US1] Add the icon's texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts` under `lessonView.audio`: "Escuchar: {{item}}", "Detener: {{item}}" and a generic item name
- [X] T015 [US1] Create `FE/components/lessons/ItemAudioButton.tsx`: a real `<button type="button">` of at least 36 × 36 px that calls `useBlockAudio(blockId, content).toggle`, shows `AudioMark` (idle, playing, failed) and takes its label from T014, with the item name cut to 60 characters. It stops propagation of click, pointer-down and key-down, is never disabled, and never uses the clip's library name
- [X] T016 [US1] Create `FE/components/lessons/ItemWithAudio.tsx`: renders its children untouched when `useBlockAudio` reports no audio; otherwise a row with the item (may shrink) and `ItemAudioButton` (may not) to its right, vertically centred. The row carries the block's outer margin and clears its child's, so the group rule `[&>*>*>*]:my-0` still works
- [X] T017 [US1] In `FE/components/lessons/BlockRenderer.tsx`, wrap unlinked `TEXT`, `IMAGE` and `TEXT_INPUT`, the linked text boxes (`LinkedTargetBox`, `LinkedAnswerBox`, `LinkedBlankBox`) and the linked picture answer. The wrapper goes around the block's view, never inside a clickable element
- [X] T018 [US1] In `FE/components/lessons/LinkedImageAnswer.tsx`, keep `ActivityFeedback` below the picture and outside the icon row (adjust where T017 wraps it if needed)
- [X] T019 [P] [US1] In `FE/components/lessons/MatchingItem.tsx`, wrap the text and picture item so the icon is a sibling of its `role="button"` element
- [X] T020 [P] [US1] In `FE/components/lessons/FindErrorsItem.tsx`, do the same; the correction stays with the item
- [X] T021 [P] [US1] In `FE/components/lessons/SortItem.tsx`, do the same outside the draggable element, using the block currently shown (`slot.block`), not the place, so the icon moves with its item
- [X] T022 [P] [US1] In `FE/components/lessons/ClassifyItem.tsx`, do the same inside `ClassifyDraggable`, so the icon follows the item into its category. The outline left at its home and the dragged copy show no icon
- [X] T023 [US1] Verify in the browser with quickstart scenarios 3, 5, 6, 7, 8, 9 and 15 for texts, pictures and text boxes, also after the activity is solved, and fix what fails

**Checkpoint**: learners can listen to every text, picture and text box without affecting any activity.

---

## Phase 4: User Story 2 - Teacher attaches audio to an item (Priority: P1)

**Goal**: The teacher adds, changes and removes clips in the editors of texts, pictures and text boxes.

**Independent Test**: Upload a clip from a text's editor, save, reopen and see it; publish and confirm the public response and page carry it.

- [X] T024 [P] [US2] Add a hint for the audio field to `lessonAudio` in `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: a sound icon appears beside the element and plays the clip. Change `buttonHint` to say that inside an activity only the icon plays it
- [X] T025 [P] [US2] In `FE/components/admin/lessons/TextBlockEditor.tsx`, add `AudioAttachmentField`. Take the initial clip separately and give TipTap only the document. Changing only the clip counts as unsaved. `onSave` passes the document and the `audioId`. Saving still requires visible text
- [X] T026 [P] [US2] In `FE/components/admin/lessons/ImageBlockEditor.tsx`, add `AudioAttachmentField`, include the clip in the unsaved check, and pass `audioId` in `onSave`
- [X] T027 [P] [US2] In `FE/components/admin/lessons/TextInputBlockEditor.tsx`, do the same
- [X] T028 [US2] In `FE/components/admin/lessons/PageContentEditor.tsx`, pass the clip through `save` (new and existing texts, at top level and in groups), `saveImage` and `saveTextInput`, and give every `TextBlockEditor` its initial clip. Search `FE` for any other caller that saves these types and make sure it sends `audioId`, because leaving it out removes the clip
- [X] T029 [US2] Verify in the browser with quickstart scenarios 1, 2 and 13. Also: edit only the text of an item with audio and confirm the clip stays; check that the builder card plays the clip and that a theory lesson accepts it (theory lesson: not checked in the browser)

**Checkpoint**: the feature works from upload to listening. This is the MVP.

---

## Phase 5: User Story 3 - Learner listens to answer buttons before choosing (Priority: P2)

**Goal**: Audio buttons inside activities play only from the icon; clicking the button only answers or selects.

**Independent Test**: Publish a choice question with two audio buttons, listen to both, and confirm nothing was submitted.

- [X] T030 [US3] In `FE/components/lessons/BlockRenderer.tsx`, wrap every button with `activityId` in `ItemWithAudio` and stop passing `blockId` to its `ButtonBlockView`. Choice feedback stays outside the row. Buttons without `activityId` keep `blockId` and play on click
- [X] T031 [P] [US3] In `FE/components/lessons/LinkedItemButton.tsx`, do the same with the icon outside the draggable element
- [X] T032 [P] [US3] In `FE/components/lessons/MatchingItem.tsx`, do the same for the button item
- [X] T033 [P] [US3] In `FE/components/lessons/FindErrorsItem.tsx`, do the same for the button item
- [X] T034 [P] [US3] In `FE/components/lessons/SortItemContent.tsx`, stop passing `blockId` to the button, and wrap the button item in `FE/components/lessons/SortItem.tsx` and `FE/components/lessons/ClassifyItem.tsx`
- [X] T035 [US3] Update the comments that say wrappers pass `blockId` on so the button plays, in `FE/components/lessons/ButtonBlockView.tsx`, `SortItem.tsx` and `ClassifyItem.tsx`
- [X] T036 [US3] Verify in the browser with quickstart scenarios 4 and 10, and repeat 3, 5, 7 and 8 with buttons. Confirm that the icon works on a locked button and that a button of an unfinished activity still plays on click

**Checkpoint**: all item types behave the same way in every activity.

---

## Phase 6: Polish & Cross-Cutting

- [X] T037 [P] In `content/lib/compile.mjs`, accept `audio` on `TEXT`, `IMAGE` and `TEXT_INPUT`, and add `audioId` to the content in `shown` so the app's own sort and classify rules see it. Update the option comments in `content/lib/blocks.mjs`
- [X] T038 [P] In `content/lib/decompile.mjs`, write `audio` for `img`, `box`, `text` and `raw`; a text with a clip but no id becomes `text(…, { audio })` instead of a plain string
- [X] T039 Verify quickstart scenario 14 on a disposable test lesson (done on a throwaway schema of `kuky_test`, not `kuky_dev`): pull a page with clips on a text, a picture and a text box, save it, and confirm all three remain
- [X] T040 [P] Add `audio` to the options of `img`, `box` and `text` in the block table of `.claude/skills/lesson-content/SKILL.md`
- [X] T041 [P] Update `.claude/rules/lesson-pages.md` (**Lesson page audio**: five types, the icon, buttons inside activities, the new components, V72) and `.claude/rules/lesson-activities.md` (sort and classify item keys include the clip). Keep `CLAUDE.md` unchanged
- [X] T042 Verify accessibility and layout in the browser with quickstart scenarios 11 and 12: keyboard, accessible names, 375 px phone, six-item row, group spacing, slide page
- [X] T043 Run the full checks: `./gradlew test` in `back-end/`, `npm run lint` and `npm run build` in `front-end/`. Compare with T001

---

## Dependencies & Execution Order

```text
Setup (T001) → Foundational (T002-T013) → US1 (T014-T023) → US3 (T030-T036) → Polish
                                        → US2 (T024-T029) ─────────────────→ Polish
```

- **Foundational**: T006 needs T003, T007 needs T004, T008 needs T005; T009 needs T002-T004; T010 needs T005 and T009; T012 and T013 need T011.
- **US1**: T015 needs T014; T016 needs T015; T017-T022 need T016; T018 follows T017.
- **US2**: independent of US1 for storing clips. Hearing one on the public page or in a builder card needs US1.
- **US3**: needs US1's wrapper and edits the same files, so it comes after US1.
- **Polish**: T037 and T038 need only the Foundational phase; T039 needs both.
- T014 and T024 edit the same locale files: do not run them at the same time.

## Parallel Examples

```text
Foundational:  T003, T004, T005 together, then T006, T007, T008 together
US1:           T019, T020, T021, T022 together, after T016
US2:           T025, T026, T027 together, then T028
US3:           T031, T032, T033, T034 together
Polish:        T037, T038, T040, T041 together
```

## Implementation Strategy

1. **MVP**: Phases 1 to 4. US1 and US2 are both P1 and only useful together: the teacher attaches, the learner listens.
2. **Then US3**: changes how existing audio buttons behave, so it can be reviewed and released separately.
3. **Content tool (T037-T039)**: finish before anyone runs the lesson content tool on a page with the new clips. Until then, saving such a page would remove them.
