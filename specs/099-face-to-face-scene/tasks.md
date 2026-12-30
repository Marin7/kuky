# Tasks: Face-to-Face Scene Activity

**Input**: Design documents from `specs/099-face-to-face-scene/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [contracts/authoring-formats.md](contracts/authoring-formats.md)

**Tests**: Back-end tests are included because the plan calls for them. The front-end has no unit-test runner; it is checked in the browser with the scenarios in [quickstart.md](quickstart.md).

**Organization**: Grouped by user story. `[P]` = different files and no dependency on an unfinished task.

**Path shorthand**: `BE` = `back-end/src/main/java/com/kuky/backend/lessons`, `BT` = `back-end/src/test/java/com/kuky/backend/lessons`, `BR` = `back-end/src/main/resources`, `FE` = `front-end/src`.

**Rule for the whole feature**: chats must behave exactly as before. Shared code gets new options whose defaults are the chat's behaviour, and no existing chat test is weakened.

## Phase 1: Setup

- [X] T001 Confirm with `git status` that the earlier chat changes (`BE/service/ChatContent.java`, `BE/service/Countries.java`, `FE/lib/chatActivity.ts`, `FE/lib/countries.ts` and the rest) are committed. If they are not, ask the user before going on; do not commit, revert or reformat them unasked
- [X] T002 Confirm the baseline: `./gradlew test` in `back-end/` passes with the integration tests actually run (`kuky_test` reachable, not skipped), and `npm run lint` and `npm run build` pass in `front-end/`. Note any failure that exists before this feature

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: The API stores, publishes, checks and reveals scenes and protects their clips; the front-end has the types and rules.

### Back-end: content and storage

- [X] T003 Create `BR/db/migration/V74__scene_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check` with `SCENE` added to the lists of `V73__chat_blocks.sql`. First check that 74 is still the next free version
- [X] T004 In `BE/service/ChatContent.java`, split out what scenes share, without changing any result: `normalizeMessages` (the `messages` part of `normalize`, including the 409 over 10) and `messageProblems` (every problem except `CONTACT`, same order). Make the `prompt` and `explanation` cleaning reusable. `BT/ChatContentTest.java` must pass unchanged
- [X] T005 Create `BE/service/SceneContent.java` (pure, no Spring): `CHARACTERS` = Paula, Martin, Chica; `normalize` per the "Stored content" table of data-model.md (missing or unknown character → `IllegalArgumentException` with a Spanish message naming the three); `problems` and `isPlayable` from `messageProblems`; `publicView` with `prompt`, `character`, `hasAudio` and `opening`. Messages, segments and checking come from `ChatContent` (after T004)
- [X] T006 [P] Create `BT/SceneContentTest.java`: each character accepted; missing, unknown, lower-case and non-text characters refused; `contact`, `audioVersion` and other unknown fields dropped; message limits still apply; each problem code and never `CONTACT`; `publicView` never contains `correct`, `answers`, `explanation` or a line after the next reply; an opening with several lines without a reply (after T005)
- [X] T007 In `BE/model/PageBlock.java`, treat `SCENE` like `CHAT` in `publicContent()` (only `prompt`) and `viewContent()` (`audioVersion` on each audio message, on a copy). Extend `BT/PageBlockPublicContentTest.java` with a scene: missing this would send the answers to visitors
- [X] T008 [P] In `BE/repository/PageBlockRepository.java`, make the clip versions in `selectBlock` cover `type IN ('CHAT', 'SCENE')`
- [X] T009 [P] In `BE/service/PageLayout.java`, refuse a `SCENE` inside a group. Extend `BT/PageLayoutTest.java` and `BT/TheoryBlocksTest.java` for `SCENE`

### Back-end: service, public page and clips

- [X] T010 In `BE/service/PageBlockService.java`, add `TYPE_SCENE` and one `isConversation(type)`. Create and update normalize through `SceneContent`, refuse a `parentId`, and lock and require the clips as chats do. Check and reveal accept both types; the completeness rule is chosen by type, because `ChatContent.isPlayable` needs a contact and would answer 404 for every scene (after T005)
- [X] T011 In `BE/service/PublicPageAssembler.java`, put `SceneContent.publicView` in `linkedPublic` for a playable `SCENE`, and add a non-playable one to `hiddenActivities` (after T005, T007)
- [X] T012 [P] In `BE/repository/LessonAudioRepository.java`, make `uses` cover `type IN ('CHAT', 'SCENE')`, so usage counts, usage lists and the delete check all include scenes

### Back-end: tests

- [X] T013 Create `BT/SceneBlockIntegrationTest.java`, modelled on `BT/ChatBlockIntegrationTest.java`, covering contracts/api.md: create and save unfinished; every error of the teacher table; hidden until complete; the public JSON gives nothing away; check right, wrong and at the end; reveal of a written step and 422 for an options step; 404 for a step without a reply; edits stay in the draft until publish, and discard restores; signed-out access (after T010, T011)
- [X] T014 Extend `BT/LessonAudioIntegrationTest.java`: a clip used only by a scene cannot be deleted while it is in the draft only, the published version only, or both, nor after a discard; it can be deleted once unused; `usageCount` counts a scene once; replacing the recording changes `audioVersion` in the scene (after T008, T010, T012)
- [X] T015 Run `./gradlew test` in `back-end/`, confirm in the report that the integration tests were not skipped, and fix any failure (after T003–T014)

### Front-end: types and rules

- [X] T016 In `FE/lib/pageBlocks.ts`, add `SCENE_CHARACTERS`, the public and admin scene types (sharing the chat's message types), `DEFAULT_SCENE` (Paula, no messages), `createSceneBlock` and `updateSceneBlock`, and add the block to the `PageBlock` and admin unions. Do not import images here: the lesson tool loads this file in Node
- [X] T017 In `FE/lib/chatActivity.ts`, split `messageProblems` out of `chatProblems`, add `sceneProblems` (same codes and order as T005), and let `chatActions` take the content of either type. Use only type syntax that Node can strip (after T016)

**Checkpoint**: a scene can be created, published, checked and revealed through the API, and all back-end tests pass.

---

## Phase 3: User Story 1 - Learner talks with a character by choosing replies (Priority: P1)

**Goal**: A learner completes a scene by choosing replies and pressing **Continuar**; no line changes by itself.

**Independent Test**: Create and publish a three-line scene with options through the API (T013 shows the requests), then complete it on the public page with one wrong choice along the way.

- [X] T018 [P] [US1] Create `content/art/characters.mjs`: a script that writes `FE/assets/characters/paula.svg`, `martin.svg` and `chica.svg` from `paula()`, `martin()` and `chica()` in `content/art/kit.mjs`, with a transparent background, the same frame size for all three and nothing cut off. Run it, look at the three pictures and mention the command in `content/README.md`
- [X] T019 [P] [US1] In `FE/components/lessons/useChat.ts`, add the option `paced` (default off) and `goOn()`: when paced, only the first line of the opening or of a new segment appears at once, no timer runs, and `goOn()` shows the next queued line. `done`, `current`, tries and failures stay shared (after T017)
- [X] T020 [P] [US1] In `FE/components/lessons/ChatReplyArea.tsx`, add `look: "chat" | "scene"` (default `chat`) for options, text field, send and reveal buttons. The scene look uses the site's theme colours, light and dark; behaviour and the chat's look do not change
- [X] T021 [US1] Create `FE/components/lessons/SceneCharacter.tsx`: the drawing by character name (`import url from "@/assets/characters/…svg"`, `alt=""`) and the visible name, on a plain light panel that also works in dark mode (after T018)
- [X] T022 [P] [US1] Create `FE/components/lessons/SceneBubble.tsx`: the character's speech bubble with its tail pointing down to the drawing, and the learner's bubble on the right in a different style; hidden speaker names; long text wraps
- [X] T023 [US1] Create `FE/components/lessons/SceneBlockView.tsx`: instruction; bubble above the character, in normal flow with a minimum height so it never covers the face; the learner's latest reply; then the reply area or **Continuar**; feedback. **Continuar** ignores clicks with `event.detail` above 1. When done, show the whole conversation with speaker names in place of the reply area, scrolling inside a maximum height, and the explanation. The current line is a polite live region read as a whole; the final conversation is not live. Move focus to the next control, or to the conversation at the end, never on load or when the learner is elsewhere. Report completion with `useReportActivityDone`; do not register with `useMergedCheck` (after T018–T022)
- [X] T024 [US1] Render `SCENE` in `FE/components/lessons/BlockRenderer.tsx`, and add it to `ACTIVITY_BLOCK_TYPES` in `FE/lib/pageProgress.ts` so moving to the next page waits for it (after T023)
- [X] T025 [P] [US1] Add the learner texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: scene label with the character's name, **Continuar**, the final conversation's title. Reuse the chat's texts where they fit
- [X] T026 [US1] Check story 1 in the browser with quickstart sections 1 (steps 4, 5, 7) and 2, with each character, at 360 pixels wide, on a slide page and in dark mode. Then complete an existing chat to confirm that it still paces itself and looks the same (after T024, T025)

**Checkpoint**: learners can complete a scene with options.

---

## Phase 4: User Story 2 - Teacher creates a scene (Priority: P1) 🎯 MVP

**Goal**: The teacher writes, tries and publishes a scene without help.

**Independent Test**: In the builder, create a scene with options, change its character, try it, reorder two lines, save, reopen, publish and see it on the public page.

- [X] T027 [US2] Move the shared parts of `FE/components/admin/lessons/ChatEditor.tsx` into a new `FE/components/admin/lessons/ConversationEditor.tsx`: instruction, message list, explanation, equal-options check, unsaved changes, save and cancel. It receives the speaker field and its value. `ChatEditor.tsx` keeps only the contact name and works as before; `ChatMessageEditor.tsx` and `chatMessageDraft.ts` do not change
- [X] T028 [US2] Create `FE/components/admin/lessons/SceneEditor.tsx` on top of `ConversationEditor.tsx`: a radio group with the picture and name of the three characters, usable with the keyboard. Changing the character keeps the lines (after T021, T027)
- [X] T029 [P] [US2] Make `FE/components/admin/lessons/ChatBlockCard.tsx` work for both types: label, speaker and problems (`chatProblems` or `sceneProblems`) come from the block's type
- [X] T030 [P] [US2] Make `FE/components/admin/lessons/ChatPreview.tsx` render `SceneBlockView` for a scene and `ChatBlockView` for a chat, with the same **Reiniciar** (after T023)
- [X] T031 [US2] Wire `SCENE` into `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir escena cara a cara** button (hidden on theory pages), save handler with the "too many messages" case, card, editor and preview, both lists of activity types (around lines 820 and 1145), and the delete dialog title and body (after T028–T030)
- [X] T032 [P] [US2] Add the builder texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: add button, card label, character picker, delete title and body
- [X] T033 [US2] Add `scene()` to `content/lib/blocks.mjs`, and support it in `content/lib/compile.mjs` (add to `ACTIVITIES`; reuse `chatMessage`; unknown or missing character is an error, incomplete a warning) and `content/lib/decompile.mjs` (share the chat's message writer). In `content/lesson.mjs` add `scene` to the import list of new files and to the tracker labels. Clip names work already, because `chatMessage` handles them. Without this, `pull` and `show` fail on any page with a scene (after T017)
- [X] T034 [US2] Check story 2 in the browser with quickstart section 1 (steps 1–3) and the draft preview; edit and save an existing chat; then `pull` the scene's page, `apply` it and confirm with `show` that nothing changed (after T031–T033)

**Checkpoint**: MVP. The teacher can create scenes with options and learners can complete them.

---

## Phase 5: User Story 3 - Character speaks with audio (Priority: P2)

**Goal**: A line can be a clip, and the scene shows when the character is speaking.

**Independent Test**: Publish a scene whose first line is audio, play it twice, stop it once, reply, and play it again from the conversation at the end.

- [X] T035 [US3] In `FE/components/lessons/SceneBubble.tsx`, add the audio line: a play and stop button using `useBlockAudio` with the key `<blockId>:<step>`, a sound wave, "Hablando…" while it plays, and the failed state. Its accessible name uses the character's name, never the clip's
- [X] T036 [US3] In `FE/components/lessons/SceneBlockView.tsx` and `SceneCharacter.tsx`, make the character sway slightly while the current line plays, not with reduced motion; stop the clip when the line changes, only if it belongs to this block (`usePageAudio`); and make audio lines playable in the final conversation (after T035)
- [X] T037 [P] [US3] In `FE/lib/pageAudio.ts`, treat `SCENE` like `CHAT`, so the mute control is there from the start
- [X] T038 [P] [US3] Add the audio texts to `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`: character speaking, name of an audio line
- [X] T039 [US3] Check story 3 in the browser with quickstart section 3, including the audio choice in the scene editor, another block's clip playing while a line changes, and a clip that fails to load (after T035–T038)

**Checkpoint**: scenes work as listening exercises.

---

## Phase 6: User Story 4 - Learner writes the reply (Priority: P2)

**Goal**: A line can expect a written reply, with **Mostrar respuesta** after three wrong tries.

**Independent Test**: Publish a scene with one written reply; send an empty text, a wrong one and the right one; then reload and reveal it after three wrong tries.

- [X] T040 [US4] In `FE/components/lessons/ChatReplyArea.tsx` and `SceneBlockView.tsx`, finish the written reply in the scene look: field, send button, wrong feedback tied to the field, and **Mostrar respuesta**, whose text appears in the learner's bubble. Focus goes to the field when such a line appears
- [X] T041 [US4] Check story 4 in the browser with quickstart section 1 (steps 6, 8, 9) in the builder, the draft preview and the public page, including "Soy de {país}" and "Me llamo…", and the phone keyboard at 360 pixels wide. Check a written reply in an existing chat too (after T040)

**Checkpoint**: both kinds of reply work.

---

## Phase 7: User Story 5 - Scenes written outside the builder (Priority: P3)

**Goal**: Scenes can be exported with their clips and imported from JSON.

**Independent Test**: Load a lesson file with a scene that uses options, a written reply and audio, read it back and compare; then import a scene from JSON and complete it.

- [X] T042 [US5] In `BE/service/ActivityImport.java`, add kind `SCENE` following contracts/authoring-formats.md: `blocks` optional as for `CHAT`, `character` checked at path `character`, messages read with `readChatMessage`, incomplete scenes refused, and the activity alone as default layout. Share the problem texts with `CHAT`
- [X] T043 [P] [US5] Create `BR/activity-import/examples/scene.json`, describe `SCENE` and when to use it instead of `CHAT` in `BR/activity-import/instructions.md` (also where it says that only `CHAT` has no blocks), and register the example and the character names in `BE/service/ActivityImportInstructions.java`
- [X] T044 [US5] Extend `BT/ActivityImportTest.java`: a valid scene, missing and unknown character, a line with `audio`, an incomplete scene, and `blocks` still required for the other kinds. Confirm that `BT/ActivityImportIntegrationTest.java` covers the new example, then run `./gradlew test` in `back-end/` (after T042, T043)
- [X] T045 [P] [US5] In `FE/lib/activityImport.ts`, add the `SCENE` kind and its summary (character, then the chat's lines), and add its name to the import kinds in `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`
- [X] T046 [P] [US5] In `content/lib/export.mjs`, make `chatClips` cover `type IN ('CHAT', 'SCENE')`, so production gets the clips of scenes
- [X] T047 [US5] Check story 5 with quickstart section 4. For the export, load the file into a scratch database that has the current migrations, never into production, and play the scene's clip from it (after T033, T044–T046)

**Checkpoint**: all stories work.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T048 [P] Document the activity in `.claude/rules/lesson-activities.md` (block type, what it shares with the chat, **Continuar**, drawings and their script, lesson files, import) and add `Scene` to its `paths:` patterns. Update the audio entry in `.claude/rules/lesson-pages.md` to say chats and scenes. In `CLAUDE.md` add only the activity's name to the table
- [X] T049 [P] Add `scene` to the activity table of `.claude/skills/lesson-content/SKILL.md`, with an example and when to use it instead of `chat`
- [ ] T050 Go through quickstart section 5: 360 pixels, slide page with 10 lines, keyboard only, reduced motion, screen reader names and announcements, and two scenes with the same character on one page. Done except listening with a real screen reader and emulating reduced motion
- [X] T051 Go through quickstart section 6: existing chats from start to end and in the builder, every other activity type, and the existing import examples
- [X] T052 Compare the three locales for missing scene texts, and compare `SCENE_CHARACTERS` and the problem codes in `FE/lib/pageBlocks.ts` and `FE/lib/chatActivity.ts` with `BE/service/SceneContent.java`. Search the code for `"CHAT"` and `'CHAT'` and confirm that each place either covers `SCENE` or is about chats only
- [X] T053 Final run: `./gradlew build` in `back-end/`, `npm run lint` and `npm run build` in `front-end/`. Format only the files this feature touched

---

## Dependencies & Execution Order

```text
Setup (T001–T002) ─► Foundational (T003–T017) ─► US1 (T018–T026) ─► US2 (T027–T034)  MVP
                                                                        │
                                                   ┌────────────────────┼───────────────┐
                                                   ▼                    ▼               ▼
                                             US3 (T035–T039)     US4 (T040–T041)   US5 (T042–T047)
                                                   └────────────────────┼───────────────┘
                                                                        ▼
                                                               Polish (T048–T053)
```

- **US1** needs only the foundation; its test scene is created through the API.
- **US2** uses the view of US1 for its preview and the drawings for its picker.
- **US3** and **US4** both edit `SceneBlockView.tsx` (T036, T040), so do those one after the other.
- **US5**: the import (T042–T045) and export (T046) need only the foundation. Checking them needs T033, US3 and US4.
- The locale files are edited in several stories: `[P]` on those tasks means parallel to the same story's components, not to another story's locale task.

## Parallel Examples

**Foundation**: T008, T009 and T012 at any time; T006 and T007 once T005 is done. T016 and T017 can run alongside the back-end.

**US1**: T018, T019, T020, T022 and T025 together; T021 once T018 is done; then T023.

**US2**: T029, T030, T032 and T033 while T027 and T028 are written.

**US3**: T037 and T038 alongside T035.

**US5**: T043, T045 and T046 while T042 is written.

## Implementation Strategy

1. **MVP**: Phases 1–4 (T001–T034). US1 alone is not releasable, because scenes could only be created through the API.
2. **Add US3 and US4**, in either order. Each can be released on its own.
3. **Add US5** once scenes are used in the lessons.
4. **Polish** before merging. If the MVP is released first, do T048–T053 for what it contains.

The scene editor reuses the chat's message editor, so it offers audio lines and written replies from the MVP on, before US3 and US4 are finished. Do not publish scenes that use them until those phases are done.
