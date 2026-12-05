---

description: "Task list for the Fill-in-the-Answer Activity"
---

# Tasks: Fill-in-the-Answer Activity

**Input**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Note**: Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (`BE/`), back-end tests under `back-end/src/test/java/com/kuky/backend/` (`BET/`), front-end under `front-end/src/` (`FE/`). The block type is `FILL_ANSWER`; content is `{prompt, answers[1..5], explanation}`. Model it on `ACTIVITY` (spec 069) but childless.

## Phase 1: Setup

- [X] T001 `back-end/src/main/resources/db/migration/V47__lesson_page_fill_answer_blocks.sql`: drop `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`; re-add `type IN ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP','ACTIVITY','FILL_ANSWER')` and `type NOT IN ('GROUP','ACTIVITY','FILL_ANSWER') OR parent_block_id IS NULL`. No data conversion (copy the constraint names/shape from V46).

## Phase 2: Foundational (blocks both stories)

- [X] T002 [P] `BE/lessons/service/FillAnswerContent.java`: pure (no Spring) whitelist normalizer. `normalize(JsonNode, boolean allowEmptyAnswers)` → exactly `{prompt, answers, explanation}`: prompt trimmed 1–300 chars, answers array of 1–5 strings (0 allowed only when `allowEmptyAnswers`, for the freshly created draft) each trimmed 1–100 (dedupe by `matchKey`, keep first spelling and order), explanation text-only 0–300 (`""` when absent), no control characters, unknown keys dropped, anything invalid → `IllegalArgumentException` with a Spanish message (→ 422). Also `matchKey(String)` (trim → collapse whitespace → NFC → `toLowerCase(Locale.ROOT)`), `matches(content, typed)` (typed longer than 500 chars → false), `answers(...)`, `firstAnswer(...)`, `explanation(...)`, `isPlayable(content)` (≥ 1 answer) and constants `MAX_PROMPT_LENGTH=300`, `MAX_ANSWER_LENGTH=100`, `MAX_ANSWERS=5`, `MAX_EXPLANATION_LENGTH=300`, `MAX_TYPED_LENGTH=500`. Javadoc notes the `FILL_ANSWER_*` mirror in `FE/lib/pageBlocks.ts`.
- [X] T003 [P] `BET/lessons/FillAnswerContentTest.java` (pure unit): limits (prompt 0/301, 0 or 6 answers, blank/101-char answer, 301-char explanation), dedupe (`"soy"`, `" SOY "` → one, first kept), unknown keys dropped, non-text explanation refused, matching vectors (`Soy`, `  soy `, `SOY`, `"yo  soy"` matches `"yo soy"`), `"está"` ≠ `"esta"`, NFC vs NFD `é` equal, punctuation significant (`"soy."` ≠ `"soy"`), typed over 500 chars → false, `isPlayable`.
- [X] T004 [P] `BE/lessons/model/PageBlock.java`: `publicContent()` returns `{prompt}` for a `FILL_ANSWER` (never `answers`/`explanation`); `viewContent()` unchanged. Add cases to `BET/lessons/PageBlockPublicContentTest.java`.
- [X] T005 `BE/lessons/service/PageLayout.java`: a `FILL_ANSWER` is a leaf that is valid only as a top-level row entry — in a `groups` entry (group or activity) → `IllegalArgumentException` (422). Add cases to `BET/lessons/PageLayoutTest.java`.
- [X] T006 `BE/lessons/service/PageBlockService.java`: `TYPE_FILL_ANSWER`; create/update normalise through `FillAnswerContent` (create stores the default draft `{prompt:"Completa: ___", answers:[], explanation:""}` with `allowEmptyAnswers=true`; every teacher update uses `allowEmptyAnswers=false`, so saving 0 answers → 422 per FR-002); `parentId` on create → 422; excluded from group-child eligibility; block-limit and row rules as every top-level block; `check(blockId, ...)` dispatches on type (ACTIVITY keeps `buttonId`; FILL_ANSWER takes `answer`, missing/non-text → 422, unknown/non-playable → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`); new `reveal(blockId)` → first answer + explanation (404 for unknown/wrong type/non-playable).
- [X] T007 `BE/lessons/service/LessonPageService.java`: the public lesson view omits a `FILL_ANSWER` that is not playable and serialises playable ones with `publicContent()` only.
- [X] T008 [P] `BE/lessons/dto/CheckAnswerRequest.java` (add nullable `String answer`; still no bean validation), `BE/lessons/dto/RevealAnswerResponse.java` (`answer`, `explanation` with `@JsonInclude(NON_EMPTY)`), `BE/lessons/controller/LessonBlockCheckController.java`: pass both fields to `check`, add `POST /{blockId}/reveal`; `BE/config/SecurityConfig.java`: `permitAll` for `POST /api/v1/lesson-page-blocks/*/reveal`.
- [X] T009 [P] `FE/lib/pageBlocks.ts`: `FILL_ANSWER_PROMPT_MAX_LENGTH=300`, `FILL_ANSWER_ANSWER_MAX_LENGTH=100`, `FILL_ANSWER_MAX_ANSWERS=5`, `FILL_ANSWER_EXPLANATION_MAX_LENGTH=300`, `FILL_ANSWER_WRONG_TRIES_TO_REVEAL=3`, `DEFAULT_FILL_ANSWER`, public/admin block types added to the `PageBlock`/`AdminPageBlock` unions, `createFillAnswerBlock`, `updateFillAnswerBlock`, `checkFillAnswer(blockId, answer)`, `revealFillAnswer(blockId)`, `normalizeAnswer` (identical rules to `FillAnswerContent.matchKey`) and `fillAnswerChecker(blockId, content)` (local compare when the content carries `answers`, i.e. admin content). Keep limits mirrored with T002.
- [X] T010 [P] `FE/lib/pageLayout.ts`: add `FILL_ANSWER` to the `noGroup` set used by the arrangement moves (it can never go into a group or activity, and nothing is dropped into it); extend the layout unit tests if the file has them.
- [X] T011 [P] `FE/lib/pageBlocks.ts` (same file as T009, do after it) `splitPrompt(prompt)` → `{before, after, inline}` splitting on the first `___`; shared by the public view and the builder preview.

**Checkpoint**: `./gradlew test` passes the new pure tests; `npm run lint` and the type check pass.

## Phase 3: US1 — Teacher builds a fill-in activity (P1)

**Goal**: add, edit, arrange and delete a fill-in activity in the page builder, with a local preview.
**Independent test**: quickstart §Manual steps 1–3 and 6.

- [X] T012 [P] [US1] `BET/lessons/FillAnswerBlockIntegrationTest.java` (CI only, same style as `ActivityBlockIntegrationTest`): admin create/update/delete; invalid content → 422 and unchanged; duplicate answers stored once; `parentId` and group-placement refused; page block limit → 409; non-admin refused (401/403); layout round-trip.
- [X] T013 [P] [US1] `FE/components/admin/lessons/FillAnswerEditor.tsx`: form for question (counter, 300), accepted answers list (add/remove, up to 5, 100 each, order = reveal order), optional explanation (300); client validation with the shared constants; dedupe preview via `normalizeAnswer`; Save/Cancel like `ActivityDetailsEditor`.
- [X] T014 [P] [US1] `FE/components/admin/lessons/FillAnswerBlockCard.tsx`: card frame "Completar · n respuestas", notice "visitors cannot see it until it has an accepted answer", Edit/move/delete controls matching `ActivityBlockCard`, slot for the try-it preview.
- [X] T015 [US1] `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de completar** button (top level only, creates the default block and opens `FillAnswerEditor`), `renderFillAnswer`, save via `updateFillAnswerBlock` (server errors surfaced), delete confirmation (own title/body), include in move up/down/left/right and drag-and-drop as a normal top-level block, add its id to `noGroup`, and count it as one block toward the page limit.
- [X] T016 [P] [US1] i18n strings for the builder in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (button, card title, notices, field labels, errors, delete confirmation).
- [ ] T017 [US1] Verify in the running app as teacher (quickstart steps 1–3, 6 — builder side). **Needs a teacher login.**

## Phase 4: US2 — Visitors type their answer (P1)

**Goal**: public page renders the activity, checks answers on the server, offers Mostrar respuesta after 3 wrong tries.
**Independent test**: quickstart §Manual steps 4–6.

- [X] T018 [P] [US2] Public cases in `BET/lessons/FillAnswerBlockIntegrationTest.java` (CI): public lesson JSON has only `{prompt}` (no `answers`, no `explanation`); non-playable omitted and 404 on check/reveal; check right (case/space variants) → `{correct:true, explanation?}`, wrong → `{correct:false}` only; missing `answer` → 422; over-long typed text → `{correct:false}`; ACTIVITY check with `buttonId` still works; reveal returns first answer + explanation; nothing written (row counts unchanged).
- [X] T019 [US2] `FE/components/lessons/FillAnswerBlockView.tsx`: renders the prompt as React text with a single-line `<input>` in place of the first `___` (or below), **Comprobar** button (Enter submits; empty/whitespace → hint, no call, not counted), states `idle | checking | correct | wrong | revealed | error`; wrong → "Incorrecto" and counts a try; after `FILL_ANSWER_WRONG_TRIES_TO_REVEAL` wrong tries show **Mostrar respuesta**; correct → "¡Correcto!", box locked, explanation if present; revealed → answer + explanation shown, box locked, not shown as correct; failed check/reveal → retry message, typed text kept; `aria-live` result region, input labelled by the prompt; props `checker`/`revealer` so the builder can pass local versions; no horizontal overflow on phones.
- [X] T020 [US2] `FE/components/lessons/BlockRenderer.tsx`: `FILL_ANSWER` branch using `checkFillAnswer`/`revealFillAnswer`; make the block usable inside the row grid like other blocks.
- [X] T021 [US2] `FE/components/admin/lessons/PageContentEditor.tsx` (after T015): "Probar la actividad" preview inside the card using `FillAnswerBlockView` with `fillAnswerChecker` and a local revealer (no network calls).
- [X] T022 [P] [US2] i18n strings for the public view in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (Comprobar, ¡Correcto!, Incorrecto, write-your-answer hint, Mostrar respuesta, could-not-check, solution label).
- [ ] T023 [US2] Verify in the running app signed out (quickstart steps 4–6) incl. phone width and Network tab (only `{prompt}` in the lesson JSON).

## Phase 5: Polish & cross-cutting

- [X] T024 Grep every non-admin use of `viewContent()` to confirm no path can expose `answers`/`explanation` (`rg "viewContent\(" back-end/src/main`).
- [X] T025 [P] `CLAUDE.md`: add a **Fill-in-the-answer activity** note after **Page activities** (block `FILL_ANSWER`, content shape/limits, `FillAnswerContent.matchKey` mirrored by `normalizeAnswer`, `publicContent()` = `{prompt}`, check dispatch by type, public `reveal`, 3-try gate is UI-only, V47) and mention it in the `/lecciones/{id}` and `/panel` rows of the pages table.
- [X] T026 [P] Run `cd front-end && npm run lint && npm run format`, `npx tsc --noEmit` (or the project type check) and `cd back-end && ./gradlew build`.
- [ ] T027 Run the full quickstart end to end and confirm existing pages (text, image, button, text input, group, click-the-answer activity) are unchanged (spec FR-013).

## Dependencies & execution order

- T001 first (constraints); Phase 2 before both stories. Within Phase 2: T002 → T003/T006; T004, T005, T008 after T002; T006 → T007; T009 → T011; T010 independent.
- US1 and US2 share `PageContentEditor.tsx` (T015 → T021) and the integration test file (T012 → T018); otherwise US2's public view (T019, T020) is independent of the builder UI and can proceed in parallel with US1 once Phase 2 is done.
- Polish after both stories.

## Parallel examples

- After T001: T002, T004, T008, T009, T010 in parallel (different files).
- After Phase 2: T013, T014, T016 (builder components/i18n) and T019, T022 (public view/i18n) in parallel.

## Implementation strategy

- **MVP = US1 + US2 together**: neither is useful alone (authoring without playing, or playing without authoring), so deliver Phase 1–4 as one increment; stop and validate after Phase 2 (back-end contract) and again after Phase 4.
- Every UI task is verified in a running browser (constitution), including the signed-out public page and a phone width.
