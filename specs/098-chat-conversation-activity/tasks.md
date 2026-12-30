# Tasks: Chat Conversation Activity

**Input**: Design documents from `specs/098-chat-conversation-activity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [contracts/authoring-formats.md](contracts/authoring-formats.md)

**Tests**: Back-end tests are included because the plan calls for them. The front-end has no unit-test runner; it is checked in the browser with the scenarios in [quickstart.md](quickstart.md).

**Organization**: Grouped by user story. `[P]` = different files and no dependency on an unfinished task.

**Path shorthand**: `BE` = `back-end/src/main/java/com/kuky/backend/lessons`, `BT` = `back-end/src/test/java/com/kuky/backend/lessons`, `BR` = `back-end/src/main/resources`, `FE` = `front-end/src`.

## Phase 1: Setup

- [X] T001 Confirm the baseline before changing anything: `./gradlew test` in `back-end/` passes with the integration tests actually run (`kuky_test` reachable, not skipped), and `npm run lint` and `npm run build` pass in `front-end/`. The working tree already has unrelated uncommitted changes: note any failure that exists before this feature, and do not revert or reformat those changes

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: The API stores, publishes, checks and reveals chats, protects their clips, and the front-end has the types and rules.

### Back-end: content and storage

- [X] T002 Create `BR/db/migration/V73__chat_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check` with `CHAT` added to the lists of `V66__find_errors_blocks.sql`. First check that 73 is still the next free version
- [X] T003 Create `BE/service/ChatContent.java` (pure, no Spring) with the limits as public constants and `normalize`, following every rule in the "Stored content" table of data-model.md. More than 10 messages throws `ActivityFullException`; other broken rules throw `IllegalArgumentException` with a Spanish message. Expose the normalizing of a single message so the import can report problems per message (T046). An empty object is valid (a new chat)
- [X] T004 In `BE/service/ChatContent.java`, add `problems` (the six codes of data-model.md, each with its message position or none), `isPlayable`, `audioIds`, the segment function (messages after step N up to the next one with a reply), `publicView` (`prompt`, `contact`, `hasAudio`, `opening`), the public form of a message, and the check of a step: exact position for options, `FillAnswerContent.matches` for written replies
- [X] T005 [P] Create `BT/ChatContentTest.java`: every limit at its boundary; text with a clip; equal options refused but options differing only in capitals accepted; `correct` on an empty option stored as null; empty and duplicate accepted replies dropped; unknown fields and `audioVersion` dropped; each problem code; segments for the opening, the middle, several messages without reply, and the end; `publicView` never contains `correct`, `answers`, `explanation` or later messages; written replies ignore capitals and extra spaces but not accents or punctuation (after T004)
- [X] T006 In `BE/model/PageBlock.java`, add the clip versions of a chat (map of clip id to version) as a new record component, keeping the existing constructors working. `viewContent()` adds `audioVersion` to each audio message of a `CHAT` on a copy, never on the stored content. `publicContent()` returns only `prompt` for a `CHAT`
- [X] T007 In `BE/repository/PageBlockRepository.java`, make `selectBlock` return the id-to-version map of the clips named in `content->'messages'`, computed only for `CHAT` rows, and read it in `BLOCK_MAPPER` (after T006)
- [X] T008 In `BE/service/PageBlockService.java`, add `CHAT` to `create` and `update`: refuse a `parentId` with a Spanish message like the other activities, normalize through `ChatContent`, and require every clip to exist (404 `LESSON_AUDIO_NOT_FOUND`). It needs no `requireLinks` and leaves `audio_id` null (after T003, T006)
- [X] T009 [P] In `BE/service/PageLayout.java`, refuse a `CHAT` inside a group. Extend `BT/PageLayoutTest.java` and `BT/TheoryBlocksTest.java` for `CHAT`

### Back-end: public page, check and reveal

- [X] T010 In `BE/service/PublicPageAssembler.java`, put `ChatContent.publicView` in `linkedPublic` for a playable `CHAT` and add a non-playable one to `hiddenActivities`. The draft preview keeps the full content plus the derived fields (after T004, T006)
- [X] T011 [P] In `BE/dto/`, add `step` and `option` to `CheckAnswerRequest.java`; add `next` (list of public messages, left out when null) to `CheckAnswerResponse.java` and `RevealAnswerResponse.java`, keeping their existing constructors; create `RevealAnswerRequest.java` with `step`
- [X] T012 In `BE/service/PageBlockService.java` and `BE/controller/LessonBlockCheckController.java`, implement check and reveal for `CHAT` exactly as in contracts/api.md, reading the published version only. The reveal body must be optional (`@RequestBody(required = false)`) so the other activities keep working (after T004, T011)

### Back-end: clip protection

- [X] T013 In `BE/repository/LessonAudioRepository.java`, make `usage_count` and `findUsages` also count chats whose `content` names the clip, in the draft and published tables, using JSONB containment on `messages`. A block counts once per clip. Add a method that locks clips `FOR KEY SHARE` and one that locks a clip `FOR UPDATE`
- [X] T014 In `BE/service/PageBlockService.java`, lock a chat's clips `FOR KEY SHARE` when saving, as part of the existence check of T008. In `BE/service/LessonAudioService.java`, make `delete` lock the clip `FOR UPDATE` before looking for uses, in one transaction (after T008, T013)

### Back-end: tests

- [X] T015 [P] Extend `BT/PageBlockPublicContentTest.java`: a chat's `publicContent()` has only `prompt`; `viewContent()` adds versions and leaves the stored content unchanged (after T006)
- [X] T016 Create `BT/ChatBlockIntegrationTest.java` covering contracts/api.md: create empty, save unfinished, every error of the teacher table; hidden from the public page until complete; the public JSON contains no right option, accepted reply, explanation or later message; check right, wrong and at the end; every row of the check error table; reveal of a written step, 422 for an options step; edits stay in the draft until publish, and discard restores; signed-out access; reveal without a body still works for a `FILL_ANSWER` (after T012)
- [X] T017 Extend `BT/LessonAudioIntegrationTest.java`: a clip used only by a chat cannot be deleted while it is in the draft only, in the published version only, or in both, nor after a discard; the 409 names the page; it can be deleted once no version uses it; `usageCount` counts a chat once when two messages share a clip; replacing the recording changes `audioVersion` in the chat (after T014)
- [X] T018 Run `./gradlew test` in `back-end/`, confirm in the report that the integration tests were not skipped, and fix any failure (after T005, T009, T015–T017)

### Front-end: types and rules

- [X] T019 In `FE/lib/pageBlocks.ts`, add the public and admin chat types, the `CHAT_*` limits mirroring `ChatContent.java`, `CHAT_WRONG_TRIES_TO_REVEAL = 3`, `DEFAULT_CHAT`, `createChatBlock`, `updateChatBlock`, `checkChat` and `revealChat`, and add the block to the `PageBlock` and admin unions
- [X] T020 Create `FE/lib/chatActivity.ts`: `chatProblems` (same codes and order as T004), the segment function, and `chatActions`, which calls the server for public content and answers locally when the content carries `messages`. Use only type syntax that Node can strip (no enums or parameter properties) and `@/` imports, because the lesson tool loads this file (after T019)

**Checkpoint**: a chat can be created, published, checked and revealed through the API, and all back-end tests pass.

---

## Phase 3: User Story 1 - Learner replies by choosing an option (Priority: P1)

**Goal**: A learner completes a chat by choosing replies, and wrong choices never advance it.

**Independent Test**: Create and publish a three-message chat with options through the API (T016 shows the requests), then complete it on the public page with one wrong choice along the way.

- [X] T021 [P] [US1] Create `FE/components/lessons/ChatBubble.tsx`: one text message, contact on the left and learner on the right in different styles, with a visually hidden sender name; long words wrap
- [X] T022 [US1] Create `FE/components/lessons/useChat.ts` with the state table and transitions of data-model.md: start from `opening`, send a reply once even on a double click, append the learner's message and the next segment, keep wrong options per step, treat `failed` and `stale` (`isActivityGone`) as no try. Messages that follow each other appear after a short pause, or at once with reduced motion; clear pending timers on unmount; `done` only after the last message is shown (after T020)
- [X] T023 [US1] Create `FE/components/lessons/ChatReplyArea.tsx` with the options reply: three buttons in the teacher's order; a wrong one is disabled and marked with an icon and text as well as colour; all are disabled while checking (after T022)
- [X] T024 [US1] Create `FE/components/lessons/ChatBlockView.tsx`: instruction, header with a neutral avatar and the contact's name, message list, reply area, feedback and final explanation. The list is a `role="log"` with a maximum height that scrolls itself through `scrollTop`, never the page. After a right reply, move focus to the new reply area, or to the list at the end. Report completion with `useReportActivityDone`; do not register with `useMergedCheck`. No WhatsApp name, logo or assets (after T021–T023)
- [X] T025 [US1] Render `CHAT` in `FE/components/lessons/BlockRenderer.tsx` with `chatActions`, and add it to `ACTIVITY_BLOCK_TYPES` in `FE/lib/pageProgress.ts` so **Continuar** waits for it (after T024)
- [X] T026 [P] [US1] Add the learner texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: sender "you", choose a reply, right, wrong, checking, conversation finished. Reuse the existing activity messages where they fit
- [X] T027 [US1] Check story 1 in the browser with quickstart sections 1 (steps 4, 5, 7) and 2, at 360 pixels wide and on a slide page

**Checkpoint**: learners can complete a chat with options.

---

## Phase 4: User Story 2 - Teacher creates a conversation (Priority: P1) 🎯 MVP

**Goal**: Paula writes, tries and publishes a chat without help.

**Independent Test**: In the builder, create a chat with options, try it, reorder two messages, save, reopen, publish and see it on the public page.

- [X] T028 [US2] Create `FE/components/admin/lessons/ChatMessageEditor.tsx`: the message text, the reply mode (options or no reply), and for options three fields with one marked right; character limits shown as in the other editors. The written mode is added in T038
- [X] T029 [US2] Create `FE/components/admin/lessons/ChatEditor.tsx`: instruction, contact, message list with add (up to 10), move up, move down and remove, and explanation. A message keeps its reply when moved. Refuse equal options before saving, let unfinished chats be saved, and report unsaved changes through `onDirtyChange` like `FindErrorsEditor.tsx` (after T028)
- [X] T030 [P] [US2] Create `FE/components/admin/lessons/ChatBlockCard.tsx`: the conversation in short form with the right replies marked, and one message per problem from `chatProblems`, naming the message number
- [X] T031 [P] [US2] Create `FE/components/admin/lessons/ChatPreview.tsx`: `ChatBlockView` over the saved content with local checks, plus **Reiniciar**
- [X] T032 [US2] Wire `CHAT` into `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir conversación** button (hidden on theory pages), save handler with the "too many messages" case, card, editor and preview, the `noGroup` list, the list that hides "move to group", and the delete dialog title and body (after T029–T031)
- [X] T033 [P] [US2] Add the builder texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: add button, editor labels, reply modes, problems, delete body, restart
- [X] T034 [US2] Add `chat()` to `content/lib/blocks.mjs`, and support text messages with both reply kinds in `content/lib/compile.mjs` (add to `ACTIVITIES`, rules of contracts/authoring-formats.md, incomplete is a warning) and `content/lib/decompile.mjs`. Load `chatActivity.ts` in `content/lib/app.mjs`. In `content/lesson.mjs` add `chat` to both import lists and to the tracker labels. Without this, `pull` and `show` fail on any page with a chat (after T020)
- [X] T035 [US2] Check story 2 in the browser with quickstart section 1 (steps 1–3, options only) and the draft preview; then `pull` that page, `apply` it and confirm with `show` that the conversation is the same (after T032, T034)

**Checkpoint**: MVP. Paula can create chats with options and learners can complete them.

---

## Phase 5: User Story 3 - Learner writes the reply (Priority: P2)

**Goal**: A message can expect a written reply, with **Mostrar respuesta** after three wrong tries.

**Independent Test**: Publish a chat with one written reply; send an empty text, a wrong one and the right one; then reload and reveal it after three wrong tries.

- [X] T036 [US3] In `FE/components/lessons/useChat.ts`, add the written reply: ignore empty text, keep a wrong text, count wrong tries per step, and reveal through the same path as a right reply
- [X] T037 [US3] In `FE/components/lessons/ChatReplyArea.tsx`, add a labelled text field with a send button (Enter sends), wrong feedback tied to the field for screen readers, and **Mostrar respuesta** from the third wrong try. Turn off autocorrect, autocapitalize and spell check on the field so the phone does not change or give away the reply (after T036)
- [X] T038 [US3] In `FE/components/admin/lessons/ChatMessageEditor.tsx`, add the written reply mode with 1 to 5 accepted replies and a hint: capitals and extra spaces are ignored, accents and punctuation count, and the first one is shown by **Mostrar respuesta**
- [X] T039 [P] [US3] Add the texts for the written reply to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`
- [X] T040 [US3] Check story 3 in the browser with quickstart section 1 (steps 6 and 8), in the builder, the draft preview and the public page (after T037, T038)

**Checkpoint**: both kinds of reply work.

---

## Phase 6: User Story 4 - Contact sends an audio message (Priority: P2)

**Goal**: A contact message can be a clip from the audio library.

**Independent Test**: Publish a chat whose first message is audio, play it twice, stop it once, and reply.

- [X] T041 [US4] In `FE/components/lessons/ChatBubble.tsx`, add the audio bubble: a play and stop button using `useBlockAudio` with the key `<blockId>:<step>`, the playing and failed looks of `AudioMark`, and a name such as "Mensaje de audio de Lucía" that never uses the clip's library name. It stays usable after the message is answered
- [X] T042 [P] [US4] In `FE/lib/pageAudio.ts`, make `pageHasAudio` true for a chat with `hasAudio`, or with any audio message when the content is the teacher's
- [X] T043 [US4] In `FE/components/admin/lessons/ChatMessageEditor.tsx`, add the choice between text and audio with `AudioAttachmentField`. Switching clears the other one on save, and every save sends each message's `audioId`. Show audio messages in `FE/components/admin/lessons/ChatBlockCard.tsx` with a play button
- [X] T044 [P] [US4] Add the audio texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`
- [X] T045 [US4] Check story 4 in the browser with quickstart section 3, including mute, a second audio item on the same page, and a clip that fails to load (after T041–T043)

**Checkpoint**: chats work as listening exercises.

---

## Phase 7: User Story 5 - Conversations written outside the builder (Priority: P3)

**Goal**: Chats can be written in lesson files, audio included, and imported from JSON.

**Independent Test**: Load a lesson file with a chat that uses options, a written reply and audio, read it back and compare; then import a chat from JSON and complete it.

- [X] T046 [US5] In `BE/service/ActivityImport.java`, add kind `CHAT` following contracts/authoring-formats.md: `blocks` optional for this kind only, `correct` given as text, `accepted` for written replies, audio refused with the message of the contract, problems at paths such as `messages[1].correct`, incomplete chats refused through `ChatContent.problems`, and a default layout of the activity alone
- [X] T047 [P] [US5] Create `BR/activity-import/examples/chat.json`, describe `CHAT` in `BR/activity-import/instructions.md`, and register the example and the new limits in `BE/service/ActivityImportInstructions.java`. Correct the instructions' statements that every activity needs blocks
- [X] T048 [US5] Extend `BT/ActivityImportTest.java` (every rule of T046, and that `blocks` is still required for the other kinds) and `BT/ActivityImportIntegrationTest.java` (the example imports, is playable and lands at the end of the draft), then run `./gradlew test` in `back-end/` (after T046, T047)
- [X] T049 [P] [US5] In `FE/lib/activityImport.ts`, add the `CHAT` kind and its summary lines, and add its name to the import kinds in `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`
- [X] T050 [P] [US5] In `content/lib/blocks.mjs`, `content/lib/compile.mjs` and `content/lib/decompile.mjs`, support `audio` in chat messages by clip name; an unknown or repeated clip name is an error, as for other blocks
- [X] T051 [P] [US5] In `content/lib/export.mjs`, also collect the clips named in chat `content`, from the draft and published tables, into `lesson_audio`
- [X] T052 [US5] Check story 5 with quickstart section 4. For the export, load the file into a scratch database that has the current migrations, never into production, and play the chat's clip from it (after T048–T051)

**Checkpoint**: all stories work.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T053 [P] Document the activity in `.claude/rules/lesson-activities.md` (block type, content, piece-by-piece delivery, steps, check and reveal, lesson files, import) and add `Chat` to its `paths:` patterns. Update the audio entry in `.claude/rules/lesson-pages.md`: clips inside chats have no foreign key and are protected by the usage query and row locks. Add the activity's name to the table in `CLAUDE.md` and nothing more
- [X] T054 [P] Add `chat` to the activity table of `.claude/skills/lesson-content/SKILL.md` with an example and when to use it
- [X] T055 Go through quickstart section 5: 360 pixels, slide page, keyboard only, reduced motion, screen reader names and announcements, and two chats on one page
- [X] T056 Go through quickstart section 6: every existing activity type, their **Mostrar respuesta**, and the existing import examples
- [X] T057 Compare the three locales for missing chat texts, and compare the `CHAT_*` limits and problem codes in `FE/lib/pageBlocks.ts` and `FE/lib/chatActivity.ts` with `BE/service/ChatContent.java`
- [X] T058 Final run: `./gradlew build` in `back-end/`, `npm run lint` and `npm run build` in `front-end/`. Format only the files this feature touched

---

## Dependencies & Execution Order

```text
Setup (T001) ─► Foundational (T002–T020) ─► US1 (T021–T027) ─► US2 (T028–T035)  MVP
                                                                   │
                                              ┌────────────────────┼───────────────┐
                                              ▼                    ▼               ▼
                                        US3 (T036–T040)     US4 (T041–T045)   US5 (T046–T052)
                                              └────────────────────┼───────────────┘
                                                                   ▼
                                                          Polish (T053–T058)
```

- **US1** needs only the foundation; its test chat is created through the API.
- **US2** reuses the view of US1 for its preview.
- **US3** and **US4** extend the components of US1 and US2. Both edit `ChatMessageEditor.tsx` (T038, T043), so do those one after the other.
- **US5**: the import part (T046–T049) needs only the foundation. The lesson-file part (T050) needs T034. Checking it in the browser needs US3 and US4.
- The locale files are edited in every story: `[P]` on those tasks means parallel to the components of the same story, not to another story's locale task.

## Parallel Examples

**Foundation**: after T004, tasks T005, T006 and T011 can run together. After T018, nothing blocks the front-end; T019 and T020 can also start as soon as the contracts are settled.

**US1**: T021 and T026 while T022 is written.

**US2**: T030, T031, T033 and T034 while T028 and T029 are written.

**US3**: T039 alongside T036–T038.

**US4**: T042 and T044 alongside T041.

**US5**: T047, T049, T050 and T051 while T046 is written.

## Implementation Strategy

1. **MVP**: Phases 1–4 (T001–T035). Paula can create chats with options, and learners can complete them. US1 alone is not releasable, because chats could only be created through the API.
2. **Add US3 and US4**, in either order. Each can be released on its own.
3. **Add US5** once chats are used in the lessons.
4. **Polish** before merging. If the MVP is released first, do T053–T058 for what it contains.

Written replies and audio are already supported by the back-end after Phase 2. Until US3 and US4 are done, the editor does not offer them. The lesson files already accept written replies after T034, so do not publish such a chat before US3 is done.
