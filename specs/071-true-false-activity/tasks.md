---

description: "Task list for the True/False Activity"
---

# Tasks: True/False Activity

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Note**: Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (`BE/`), back-end tests under `back-end/src/test/java/com/kuky/backend/` (`BET/`), front-end under `front-end/src/` (`FE/`). The block type is `TRUE_FALSE`; content is `{prompt, correct (true|false|null), explanation}`. Model it on `FILL_ANSWER` (spec 070): same top-level, childless plumbing; no reveal endpoint. Wherever `FILL_ANSWER` is listed next to `ACTIVITY` (constraints, `PageLayout`, `noGroup`, delete dialog, renderer), add `TRUE_FALSE` too.

## Phase 1: Setup

- [X] T001 `back-end/src/main/resources/db/migration/V48__lesson_page_true_false_blocks.sql`: drop `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`; re-add `type IN ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP','ACTIVITY','FILL_ANSWER','TRUE_FALSE')` and `type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER','TRUE_FALSE') OR parent_block_id IS NULL`. No data conversion (copy the shape of V47).

## Phase 2: Foundational (blocks both stories)

- [X] T002 [P] `BE/lessons/service/TrueFalseContent.java`: pure (no Spring) whitelist normalizer. `normalize(JsonNode, boolean allowDraft)` -> exactly `{prompt, correct, explanation}`: prompt trimmed 1-300 chars, `correct` a JSON boolean (null/absent allowed only when `allowDraft`, for the freshly created draft; a non-boolean value -> error), explanation text-only trimmed 0-300 (`""` when absent), no control characters, unknown keys dropped; anything invalid -> `IllegalArgumentException` with a Spanish message (-> 422). Also `matches(content, choice)` (`choice` equals `correct`), `explanation(content)`, `isPlayable(content)` (`correct` is a boolean) and constants `MAX_PROMPT_LENGTH=300`, `MAX_EXPLANATION_LENGTH=300`. Javadoc notes the `TRUE_FALSE_*` mirror in `FE/lib/pageBlocks.ts`.
- [X] T003 [P] `BET/lessons/TrueFalseContentTest.java` (pure unit): prompt 0/301 chars, 300 ok; `correct` true/false kept, null refused unless draft, string `"true"` refused; explanation 301 refused, absent -> `""`, non-text refused; unknown keys dropped; `matches` for all four combinations; `isPlayable` for true/false/null.
- [X] T004 [P] `BE/lessons/model/PageBlock.java`: `publicContent()` returns `{prompt}` for a `TRUE_FALSE` (never `correct`/`explanation`); `viewContent()` unchanged. Add cases to `BET/lessons/PageBlockPublicContentTest.java` (a TRUE_FALSE with `correct:false` and an explanation exposes only `prompt`).
- [X] T005 `BE/lessons/service/PageLayout.java`: add `TRUE_FALSE` to the child types refused inside a `groups` entry (next to `GROUP`/`ACTIVITY`/`FILL_ANSWER`), so it is valid only as a top-level row entry. Add cases to `BET/lessons/PageLayoutTest.java` (in a group -> 422, in an activity -> 422, top level ok).
- [X] T006 `BE/lessons/service/PageBlockService.java`: `TYPE_TRUE_FALSE`; `normalizeContent` dispatches to `TrueFalseContent` (create stores the default draft `{prompt:"Afirmacion: ...", correct:null, explanation:""}` with `allowDraft=true`; every teacher update uses `allowDraft=false`, so saving without a correct value -> 422); `parentId` on create -> 422; `check` gets a fourth parameter `Boolean choice` and dispatches `TRUE_FALSE` to a private `checkChoice` (not playable -> `PageBlockNotFoundException`, null choice -> `IllegalArgumentException` 422, wrong -> `CheckAnswerResponse(false, null)`, right -> explanation only if non-empty). ACTIVITY and FILL_ANSWER behaviour unchanged.
- [X] T007 `BE/lessons/service/LessonPageService.java`: the public lesson view omits a `TRUE_FALSE` that is not playable (next to the FILL_ANSWER filter) and serialises playable ones with `publicContent()` only.
- [X] T008 [P] `BE/lessons/dto/CheckAnswerRequest.java` (add nullable `Boolean choice`; still no bean validation) and `BE/lessons/controller/LessonBlockCheckController.java` (pass `request.choice()` to `check`). `SecurityConfig` is unchanged.
- [X] T009 [P] `FE/lib/pageBlocks.ts`: `TRUE_FALSE_PROMPT_MAX_LENGTH=300`, `TRUE_FALSE_EXPLANATION_MAX_LENGTH=300`, `DEFAULT_TRUE_FALSE` (draft: prompt text, `correct: null`, empty explanation), `TrueFalsePublicContent {prompt}` / `TrueFalseContent {prompt, correct: boolean | null, explanation}`, `TrueFalseBlock` / `AdminTrueFalseBlock` added to the `PageBlock`/`AdminPageBlock` unions, `createTrueFalseBlock(pageId, content?)`, `updateTrueFalseBlock(id, content)`, `checkTrueFalse(blockId, choice)` (POST `/lesson-page-blocks/{id}/check` with `{choice}`) and `trueFalseChecker(blockId, content)` (local compare when the content carries `correct`, i.e. admin content; otherwise server). Keep limits mirrored with T002.
- [X] T010 [P] `FE/lib/pageLayout.ts` and `FE/components/admin/lessons/PageContentEditor.tsx` (`noGroup` filter near the `ACTIVITY`/`FILL_ANSWER` check): add `TRUE_FALSE` so it can never go into a group or activity and nothing is dropped into it; extend the layout unit tests if the file has them.
- [X] T011 [P] i18n for the visitor-facing labels in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` under `pageBlocks.*`: `trueLabel`/`falseLabel` copied from the existing homework values (es Verdadero/Falso, en True/False, ro Adevarat/Fals - same diacritics as the existing `admin.homework.questions.trueLabel/falseLabel`), plus right/wrong/could-not-check messages reusing the wording the other activities already use in `pageBlocks`.

**Checkpoint**: `./gradlew test` passes the new pure tests; `npm run lint` and the type check pass.

## Phase 3: US1 - Teacher builds a true/false activity (P1)

**Goal**: add, edit, arrange and delete a true/false activity in the page builder, with a local preview.
**Independent test**: quickstart Manual steps 1-3 and 6.

- [X] T012 [P] [US1] `BET/lessons/TrueFalseBlockIntegrationTest.java` (CI only, same style as `FillAnswerBlockIntegrationTest`): admin create (draft with `correct:null`)/update/delete; update without a boolean `correct` -> 422 and unchanged; blank or 301-char prompt, 301-char explanation -> 422; `parentId` and group placement refused; page block limit -> 409; non-admin refused (401/403); layout round-trip.
- [X] T013 [P] [US1] `FE/components/admin/lessons/TrueFalseEditor.tsx`: form for statement (counter, 300), a two-option radio **Verdadero / Falso** for the correct value (required to save), optional explanation (300); client validation with the shared constants; Save/Cancel like `FillAnswerEditor`.
- [X] T014 [P] [US1] `FE/components/admin/lessons/TrueFalseBlockCard.tsx`: card frame "Verdadero/Falso", notice "visitors cannot see it until you mark it true or false" while `correct` is null (otherwise "visible to visitors"), Edit/move/delete controls matching `FillAnswerBlockCard`, slot for the try-it preview.
- [X] T015 [US1] `FE/components/admin/lessons/PageContentEditor.tsx`: **Anadir actividad verdadero/falso** button (top level only, creates the default draft and opens `TrueFalseEditor`), `renderTrueFalse`, save via `updateTrueFalseBlock` (server errors surfaced), delete confirmation (own title/body, next to the FILL_ANSWER branch), include in move up/down/left/right and drag-and-drop as a normal top-level block, count as one block toward the page limit.
- [X] T016 [P] [US1] Builder i18n strings in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (add button, card title, notices, field labels, errors, delete confirmation).
- [ ] T017 [US1] Verify in the running app as teacher (quickstart steps 1-3, 6 - builder side). Needs a teacher login.

## Phase 4: US2 - Visitors answer true or false (P1)

**Goal**: the public page renders the activity, checks the choice on the server, shows right/wrong with the explanation after a right answer.
**Independent test**: quickstart Manual steps 4-7.

- [X] T018 [P] [US2] Public cases in `BET/lessons/TrueFalseBlockIntegrationTest.java` (CI): public lesson JSON has only `{prompt}` (no `correct`, no `explanation`); draft omitted and 404 on check; check right -> `{correct:true, explanation?}`, wrong -> `{correct:false}` only; missing `choice` -> 422; ACTIVITY (`buttonId`) and FILL_ANSWER (`answer`) checks still work; nothing written (row counts unchanged).
- [X] T019 [US2] `FE/components/lessons/TrueFalseBlockView.tsx`: renders the statement as React text with two buttons (`pageBlocks.trueLabel`/`falseLabel`, so they follow the visitor's language), states `idle | checking | correct | wrong | error`; wrong -> "Incorrecto" in an `aria-live` region, both buttons stay available; correct -> "Correcto", chosen button marked, both locked, explanation if present; failed check -> retry message, activity stays unanswered; prop `check(choice)` so the builder can pass a local checker; buttons wrap/stack on phones with no horizontal overflow. Reuse the visual style of `ButtonBlockView`/`ActivityBlockView` states.
- [X] T020 [US2] `FE/components/lessons/BlockRenderer.tsx`: `TRUE_FALSE` branch using `checkTrueFalse`; usable inside the row grid like other blocks.
- [X] T021 [US2] `FE/components/admin/lessons/PageContentEditor.tsx` (after T015): "Probar la actividad" preview inside the card using `TrueFalseBlockView` with `trueFalseChecker` (local, no network call); hidden while `correct` is null.
- [ ] T022 [US2] Verify in the running app signed out (quickstart steps 4-7): statement and buttons, wrong/right behaviour, reload resets, Romanian labels, phone width, Network tab shows only `{prompt}`.

## Phase 5: Polish & cross-cutting

- [X] T023 Grep every non-admin use of `viewContent()` to confirm no path can expose `correct`/`explanation` (`rg "viewContent\(" back-end/src/main`).
- [X] T024 [P] `CLAUDE.md`: add a **True/false activity** note after **Fill-in-the-answer activity** (block `TRUE_FALSE`, content `{prompt, correct, explanation}`, `correct` null = draft/not playable, `publicContent()` = `{prompt}`, check dispatch by type with `{choice}`, no reveal, labels from the visitor's i18n, V48) and mention it in the `/lecciones/{id}` and `/panel` rows of the pages table.
- [X] T025 [P] Run `cd front-end && npm run lint && npm run format`, the type check, and `cd back-end && ./gradlew build`.
- [ ] T026 Run the full quickstart end to end and confirm existing pages (text, image, button, text input, group, click-the-answer and fill-in activities) and homework true/false are unchanged (spec FR-012).

## Dependencies & execution order

- T001 first (constraints); Phase 2 before both stories. Within Phase 2: T002 -> T003/T006; T004, T005, T008 after T002; T006 -> T007; T009 and T011 and T010 are independent of the back-end tasks.
- US1 and US2 share `PageContentEditor.tsx` (T015 -> T021) and the integration test file (T012 -> T018); otherwise US2's public view (T019, T020) is independent of the builder UI and can proceed in parallel with US1 once Phase 2 is done.
- Polish after both stories.

## Parallel examples

- After T001: T002, T004, T008, T009, T010, T011 in parallel (different files).
- After Phase 2: T013, T014, T016 (builder components/i18n) and T019 (public view) in parallel.

## Implementation strategy

- **MVP = US1 + US2 together**: neither is useful alone (authoring without playing, or playing without authoring), so deliver Phases 1-4 as one increment; stop and validate after Phase 2 (back-end contract) and again after Phase 4.
- Every UI task is verified in a running browser (constitution), including the signed-out public page and a phone width.