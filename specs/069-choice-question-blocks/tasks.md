---

description: "Task list for Lesson Page Choice Questions"
---

# Tasks: Lesson Page Choice Questions

**Input**: Design documents from `/specs/069-choice-question-blocks/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus pure unit tests for the content normalizer and the public-content filter, which run locally. No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`). Builds on specs 062–068 and mirrors spec 067 (text inputs): blocks already exist in `BE/lessons/` and `FE/components/admin/lessons/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher adds/edits/arranges/removes choice questions in the page builder (P1), US2 = visitors answer the question on the lesson page and the server checks it (P1)

---

## Phase 1: Setup

- [ ] T001 Create migration `back-end/src/main/resources/db/migration/V45__lesson_page_choice_question_blocks.sql` per [data-model.md](data-model.md): `ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;` then re-add it as `CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'CHOICE_QUESTION'))`, with a short header comment like V44's. Nothing else (V44 is the latest migration; `CHOICE_QUESTION` is 15 chars and `type` is `VARCHAR(20)`; the V40 image check already keeps `image_id` NULL).

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [ ] T002 [P] Create `BE/lessons/service/ChoiceQuestionContent.java`: pure static helper (no Spring, mirror `TextInputContent.java`/`ButtonContent.java`) with constants `MAX_PROMPT_LENGTH = 300`, `MIN_OPTIONS = 2`, `MAX_OPTIONS = 4`, `MAX_OPTION_LENGTH = 100`, `MAX_EXPLANATION_LENGTH = 300`, and `static JsonNode normalize(JsonNode content)` returning a new `ObjectNode` with exactly `prompt`, `options` (array of strings), `correctIndex` (int) and `explanation` (string, `""` when absent). Rules: every text trimmed with control characters removed (`\n\r\t` → space); prompt must be 1–300; `options` must be an array of 2–4 textual entries each 1–100 and pairwise distinct ignoring case; `correctIndex` must be an integer node within `0..options.size()-1`; `explanation` may be missing/null/empty, otherwise textual and ≤ 300; unknown keys dropped. Violations throw `IllegalArgumentException` with a Spanish message (`"La pregunta no puede estar vacía ni superar los 300 caracteres."`, `"Una pregunta necesita entre 2 y 4 opciones."`, `"Cada opción debe tener entre 1 y 100 caracteres."`, `"Las opciones no pueden repetirse."`, `"Marca cuál es la opción correcta."`, `"La explicación no puede superar los 300 caracteres."`). Also expose `static boolean isCorrect(JsonNode storedContent, int optionIndex)`, `static int optionCount(JsonNode storedContent)` and `static String explanation(JsonNode storedContent)` reading the stored shape (used by the check in T015).
- [ ] T003 [P] Create pure unit test `back-end/src/test/java/com/kuky/backend/lessons/ChoiceQuestionContentTest.java` (no DB): valid content round-trips; explanation missing/null/empty → `""`; prompt/options/explanation trimmed and control chars stripped; prompt 300 accepted / 301 or blank rejected; option 100 accepted / 101 or blank rejected; 1 option and 5 options rejected, 2 and 4 accepted; duplicate options (differing only by case/whitespace) rejected; `correctIndex` missing, non-integer (`"0"`, `1.5`), negative or ≥ size rejected; explanation 300 accepted / 301 rejected; extra keys dropped; markup like `<b>x</b>` kept verbatim; `isCorrect`/`optionCount`/`explanation` helpers read normalized content correctly (depends on T002)
- [ ] T004 [P] Add `publicContent()` to `BE/lessons/model/PageBlock.java`: returns `viewContent()` unchanged for every type except `CHOICE_QUESTION`, where it returns a new `ObjectNode` holding only `prompt` and `options` (never `correctIndex` or `explanation`); keep `viewContent()` as the full, admin-facing content (research Decision 2). Add a short Javadoc stating that `publicContent()` is the only content accessor allowed on non-teacher paths.
- [ ] T005 [P] Create pure unit test `back-end/src/test/java/com/kuky/backend/lessons/PageBlockPublicContentTest.java`: a `CHOICE_QUESTION` block's `publicContent()` has exactly `prompt` + `options` while `viewContent()` keeps `correctIndex` and `explanation`; TEXT, BUTTON, TEXT_INPUT, GROUP and IMAGE blocks return the same node from `publicContent()` as from `viewContent()` (depends on T004)
- [ ] T006 Use `publicContent()` on the public read path in `BE/lessons/service/LessonPageService.java` `getLessonView`: replace `b.viewContent()` with `b.publicContent()` in **both** `new PageBlockResponse(...)` calls (group children and top-level blocks). Grep the whole back-end for other `viewContent()` call sites: those in `PageBlockService.toAdmin` stay (admin), and any other non-admin use must switch to `publicContent()` (depends on T004)
- [ ] T007 Wire the type into `BE/lessons/service/PageBlockService.java`: add `static final String TYPE_CHOICE_QUESTION = "CHOICE_QUESTION";` and a branch in `normalizeContent` calling `ChoiceQuestionContent.normalize(content)`; verify the `imageId != null` guards in create/update already reject an image on a non-IMAGE block, that creating with `parentId` accepts the new type inside a GROUP (the 10-child limit and `GROUP_FULL` apply), and that new blocks append as their own row (depends on T002)
- [ ] T008 [P] Extend `FE/lib/pageBlocks.ts`: add `ChoiceQuestionPublicContent {prompt: string; options: string[]}`, `ChoiceQuestionContent extends ChoiceQuestionPublicContent {correctIndex: number; explanation: string}`, `ChoiceQuestionBlock` (public, `type: "CHOICE_QUESTION"`, content `ChoiceQuestionPublicContent`) and `AdminChoiceQuestionBlock` (content `ChoiceQuestionContent`); add them to the leaf-block unions (`LeafBlock`/`AdminLeafBlock`, which `GroupBlock` children reuse); export `CHOICE_PROMPT_MAX_LENGTH = 300`, `CHOICE_OPTION_MAX_LENGTH = 100`, `CHOICE_MIN_OPTIONS = 2`, `CHOICE_MAX_OPTIONS = 4`, `CHOICE_EXPLANATION_MAX_LENGTH = 300`, `DEFAULT_CHOICE_QUESTION: ChoiceQuestionContent = {prompt: "Nueva pregunta", options: ["Opción A", "Opción B"], correctIndex: 0, explanation: ""}`; add `createChoiceQuestionBlock(pageId, content = DEFAULT_CHOICE_QUESTION, parentId?)` and `updateChoiceQuestionBlock(id, content)` mirroring `createTextInputBlock`/`updateTextInputBlock` (same signatures and `apiCall` use); add `checkChoiceAnswer(blockId, optionIndex): Promise<{correct: boolean; explanation?: string}>` (POST `/api/v1/lesson-page-blocks/{id}/check` with `{optionIndex}`, `credentials: 'include'` like every other call); add a cross-reference comment with `ChoiceQuestionContent.java` (limits mirrored — keep identical)
- [ ] T009 [P] Create `FE/components/lessons/ChoiceQuestionBlockView.tsx` (named export, props `{content: ChoiceQuestionPublicContent; check: (optionIndex: number) => Promise<{correct: boolean; explanation?: string}>}`): local state machine `idle → checking → wrong | correct` plus `error`; wrapper `div.my-6`; the prompt as a plain React text child (heading-like paragraph with an id) and a `role="group"` `aria-labelledby` container of `<button type="button">` options (full width, `min-w-0`, wrap long text, stack in a column so it fits 1–3 column rows and group frames without horizontal scroll); clicking calls `check(i)` while disabling the buttons during `checking`; `wrong` marks only the clicked option as wrong (red styling + icon + visually consistent non-colour cue) and keeps the others enabled; `correct` highlights the clicked option, disables all options and shows the explanation (plain text, only if non-empty) below the result; a rejected `check` shows a short retry message and leaves the previous state; result text lives in an `aria-live="polite"` region ("Correcto" / "Incorrecto, inténtalo de nuevo" / retry message); no `<form>`, no persistence, no `dangerouslySetInnerHTML`; SSR-safe (no client-only APIs at render). Shared by the public page and the builder preview (research Decision 6).

**Checkpoint**: the type is accepted and normalized end to end, the answer is stripped from public data, and the shared visual component exists.

---

## Phase 3: User Story 1 — Teacher adds a choice question to a lesson page (Priority: P1)

**Goal**: In the page builder the teacher can add a choice question, edit its prompt, 2–4 options, correct option and optional explanation with a live clickable preview, arrange/move it (including side by side and into groups), and delete it; limits and validation hold; non-teachers are refused.

**Independent Test**: Quickstart §2 — add a question next to a text and an image, edit options, mark the correct one, save, reload (persists), try invalid content, move it into a row and a group, delete, hit the block limit.

### Tests for User Story 1

- [ ] T010 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/ChoiceQuestionBlockIntegrationTest.java` (copy setup/cleanup/helpers of `TextInputBlockIntegrationTest`): create returns 201 with the full admin content (`prompt`, `options`, `correctIndex`, `explanation`) and appended as its own row; update replaces the content; explanation omitted → stored `""`; invalid content (blank prompt, 1 or 5 options, duplicate options, blank option, `correctIndex` out of range/missing, explanation 301) → 422 `VALIDATION_ERROR` with stored data unchanged; `imageId` on a CHOICE_QUESTION → 422; creating with `parentId` of a GROUP appends it as the group's last child and the 11th child → 409 `GROUP_FULL`; the page block limit → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`; layout (`PUT …/blocks/layout`) placing the question beside a TEXT block and into a group keeps its content; deleting compacts rows/order and deleting a group deletes the question child; student and signed-out callers get 403/401 on create/update/layout/delete (FR-011)

### Implementation for User Story 1

- [ ] T011 [P] [US1] Create `FE/components/admin/lessons/ChoiceQuestionBlockEditor.tsx` modelled on `TextInputBlockEditor.tsx`/`ButtonBlockEditor.tsx` (props `initial`, `saving`, `error`, `onSave(value)`, `onCancel`, `onDirtyChange`): prompt `Input`/textarea (`maxLength` 300 with character counter via `pageBlocks.characters`); a list of 2–4 option `Input`s (`maxLength` 100), each with a "correct" radio (single choice, native `<input type="radio">` group) and a remove button (disabled at 2 options), plus an **Añadir opción** button (disabled at 4); optional explanation textarea (`maxLength` 300); client-side validation mirroring the server (blank prompt/option, duplicate options ignoring case) showing inline messages and disabling Save; the live preview uses `ChoiceQuestionBlockView` with the draft's public fields and a **local** `check` that resolves `{correct: i === draft.correctIndex, explanation}` (no network, research Decision 6); removing the correct option moves the mark to option 1; dirty tracking + cleanup effect identical to the other editors
- [ ] T012 [US1] Wire choice questions into `FE/components/admin/lessons/PageContentEditor.tsx`: import `createChoiceQuestionBlock`, `updateChoiceQuestionBlock`, `ChoiceQuestionBlockEditor`, `ChoiceQuestionBlockView`; add `addChoiceQuestion(parent: string | null)` (like `addTextInput`: `createChoiceQuestionBlock(pageId, undefined, parent ?? undefined)` → `load()` → `startEditing(block.id)`, errors through `errorMessage`); add an **Añadir pregunta** `Button` (variant outline, `disabled={busy || atLimit}`, lucide `ListChecks` icon) next to **Añadir cuadro de texto** at top level **and** in each group's add-button row (where `addTextInput(group.id)` is, `disabled` also at `GROUP_MAX_CHILDREN`); add `saveChoiceQuestion(value)` mirroring `saveTextInput`; add a `CHOICE_QUESTION` branch in the block-rendering function (editing → `ChoiceQuestionBlockEditor`, else `ChoiceQuestionBlockView` with the local checking `check`, so the builder's resting view is clickable and needs no network) so the existing type narrowing for `TextBlockEditor`/`RichTextDocument` still holds; make sure drag/move/group controls and the delete confirmation apply to it like other blocks (depends on T008, T009, T011)
- [ ] T013 [P] [US1] Add i18n strings under `pageBlocks` in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (same key shape in all three): `addChoiceQuestion`, `choicePromptLabel`, `choiceOptionLabel` (with index), `choiceCorrectLabel`, `choiceAddOption`, `choiceRemoveOption`, `choiceExplanationLabel`, `choiceExplanationHelp`, `choiceDuplicateOptions`, `choicePreview`, plus any block-type name used in the delete-confirmation/block summary (check how `addTextInput`/text-input names are used and follow suit)
- [ ] T014 [US1] Verify in the running app (constitution workflow rule): start back-end (`local` profile) + `npm run dev`, then walk Quickstart §2 on `/panel/paginas/{pageId}` — add a text block, an image and a question; edit, add/remove options, change the correct one, live-preview right/wrong (no network request), save/reload, invalid content errors, drag beside another block and into a group, delete with confirmation, limit; check the browser console for errors and capture a screenshot (depends on T001, T007, T010, T012, T013)

**Checkpoint**: User Story 1 is fully functional and testable on its own.

---

## Phase 4: User Story 2 — Visitors answer the question (Priority: P1)

**Goal**: Any visitor sees the question at its position, clicks an option, and the server says right or wrong; wrong allows retries, right locks and shows the explanation; the correct option and explanation never appear in public data; nothing is stored.

**Independent Test**: Quickstart §3 — signed-out visitor: wrong then right option, reload resets, public JSON contains neither `correctIndex` nor `explanation` (also inside a group), back-end stopped → retry message.

### Tests for User Story 2

- [ ] T015 [P] [US2] Extend `ChoiceQuestionBlockIntegrationTest.java` (same file as T010) with the public and check scenarios: public `GET /api/v1/lessons/{id}` as a signed-out caller returns the block as `{id, type:"CHOICE_QUESTION", row, content:{prompt, options}}` with **no** `correctIndex`/`explanation` keys, both at top level and as a group child (assert on the raw JSON); a page without questions returns the same shape as before; `POST /api/v1/lesson-page-blocks/{id}/check` signed out: right index → `200 {"correct":true}` plus `explanation` when set and no `explanation` key when empty; wrong index → `200 {"correct":false}` with no other keys; index `-1`, `options.length`, missing, or non-integer → 422 `VALIDATION_ERROR`; unknown id and a non-question block id → 404 `PAGE_BLOCK_NOT_FOUND`; the check works for a question inside a group; row counts/`updated_at` of `lesson_page_blocks` unchanged after checks (no writes); after the teacher edits the content the next check uses the new content

### Implementation for User Story 2

- [ ] T016 [P] [US2] Create DTOs `BE/lessons/dto/CheckAnswerRequest.java` (`record CheckAnswerRequest(Integer optionIndex)` — deliberately **no** bean-validation annotations, since those would answer 400 and the contract says 422; the service validates) and `BE/lessons/dto/CheckAnswerResponse.java` (`record CheckAnswerResponse(boolean correct, String explanation)` annotated `@JsonInclude(JsonInclude.Include.NON_NULL)` so a wrong answer or an empty explanation serializes without the key)
- [ ] T017 [US2] Add `check` to `BE/lessons/service/PageBlockService.java`: `@Transactional(readOnly = true) public CheckAnswerResponse check(UUID blockId, Integer optionIndex)` (the class is `@Transactional`; override read-only here): load via `blocks.findById`, throw `PageBlockNotFoundException` when missing **or** the type is not `CHOICE_QUESTION` (404 either way, research Decision 3); if `optionIndex == null` or outside `0..optionCount-1` throw `IllegalArgumentException("Elige una de las opciones.")` (→ 422); return `new CheckAnswerResponse(true, explanation-or-null)` when `ChoiceQuestionContent.isCorrect(...)`, else `new CheckAnswerResponse(false, null)`; no writes, no locking (depends on T002, T007, T016)
- [ ] T018 [US2] Create `BE/lessons/controller/LessonBlockCheckController.java` (`@RestController`, `@RequestMapping("/api/v1/lesson-page-blocks")`, injecting `PageBlockService`; a separate small controller because `LessonViewController` is mapped at `/api/v1/lessons`): `@PostMapping("/{blockId}/check")` takes `@RequestBody CheckAnswerRequest`, returns `200 CheckAnswerResponse` from `service.check(blockId, request.optionIndex())` (depends on T017)
- [ ] T019 [US2] Open the endpoint in `BE/config/SecurityConfig.java`: add `.requestMatchers(HttpMethod.POST, "/api/v1/lesson-page-blocks/*/check").permitAll()` next to the other public lesson matchers, before `anyRequest().authenticated()`; add a comment that it is read-only and the answer is never revealed on a wrong click (CSRF is already disabled app-wide) (depends on T018)
- [ ] T020 [US2] Add the `CHOICE_QUESTION` branch to `FE/components/lessons/BlockRenderer.tsx`: `if (block.type === "CHOICE_QUESTION") return <ChoiceQuestionBlockView content={block.content} check={(i) => checkChoiceAnswer(block.id, i)} />;` (depends on T008, T009); confirm group children (rendered through the same renderer by `GroupBlockView`) and multi-block rows render it without overflow
- [ ] T021 [P] [US2] Add the visitor-facing i18n strings under `pageBlocks` in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`: `choiceCorrect` ("Correcto"), `choiceIncorrect` ("Incorrecto, inténtalo de nuevo"), `choiceCheckFailed` ("No se pudo comprobar la respuesta. Inténtalo de nuevo."), `choiceGroupAria`, `choiceChecking`
- [ ] T022 [US2] Verify in the running app as a signed-out visitor on `/lecciones/{lessonId}?pagina=N` (Quickstart §3): wrong → "Incorrecto" and others still clickable, wrong again, right → "Correcto", locked, highlighted, explanation shown (and never after a wrong click); reload resets; Network tab shows the lesson `GET` without `correctIndex`/`explanation` (top level and inside a group) and each click is one `POST …/check` returning only `{correct}` (+ `explanation` when right); stop the back-end and click → retry message, question still unanswered; two questions on one page independent; phone viewport (`resize_window` mobile) with a question in a 3-block row and in a group fits without horizontal scroll; keyboard Tab/Enter works and the result is announced; a page without questions unchanged; reset the viewport to desktop afterwards (depends on T014, T019, T020, T021)

**Checkpoint**: Both user stories work independently and together.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [ ] T023 [P] Update `CLAUDE.md`: add a **Page choice questions** bullet after **Page text inputs** in "Key implementation notes → Back-end" (`CHOICE_QUESTION` block type in `lesson_page_blocks`, V45, content `{prompt ≤ 300, options 2–4 each ≤ 100 distinct, correctIndex, explanation? ≤ 300}`, `ChoiceQuestionContent.normalize` whitelist and its mirrored limits in `lib/pageBlocks.ts`; **`PageBlock.publicContent()` strips `correctIndex` and `explanation` — every non-admin path must use it, never `viewContent()`**; public read-only `POST /api/v1/lesson-page-blocks/{id}/check` returns `{correct}` plus the explanation only on a correct answer, wrong answers never reveal the answer; nothing is stored, a reload resets the question; `ChoiceQuestionBlockView` shared by the public page (server check) and the builder preview (local check); see `specs/069-choice-question-blocks/`), mention choice questions in the `/lecciones/{id}` and `/panel` rows of "Current pages" and in the page-builder sentence; keep the SPECKIT plan pointer
- [ ] T024 Run `npm run lint && npm run format && npm run build` in `front-end/` and `./gradlew build` in `back-end/` (integration tests skip locally; `ChoiceQuestionContentTest` and `PageBlockPublicContentTest` must pass); fix any findings
- [ ] T025 Run the full [quickstart.md](quickstart.md) once more end to end and confirm every scenario's expected outcome, and re-grep the back-end for `viewContent()` to confirm no non-admin path can leak the answer

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001) → Foundational (T002–T009) → US1 (T010–T014) → US2 (T015–T022) → Polish (T023–T025).
- US2's back-end (T016–T019) only needs Foundational, so it can be built in parallel with US1; its browser check (T022) needs a question created through US1 (or via the API).

### Task-level dependencies

- T003 → T002; T005 → T004; T006 → T004; T007 → T002; T012 → T008, T009, T011; T014 → T001, T007, T010, T012, T013; T017 → T002, T007, T016; T018 → T017; T019 → T018; T020 → T008, T009; T022 → T014, T019, T020, T021.
- Adding `ChoiceQuestionBlock` to the block unions (T008) makes `PageContentEditor.tsx` and `BlockRenderer.tsx` fail type-checking until T012/T020 add their branches, so land T008, T012 and T020 together.
- T006 must land before any public deployment of T007: a question created before the public view strips the answer would leak it.

### Parallel opportunities

- After T001: T002, T004, T008, T009 in parallel (different files); then T003, T005, T006, T007 in parallel.
- In US1: T010 (test), T011 (editor), T013 (i18n) in parallel; T012 after T011.
- In US2: T015 (test), T016 (DTOs), T021 (i18n) in parallel; T017 → T018 → T019 sequential; T020 in parallel with the back-end chain.

## Implementation Strategy

**MVP = both stories**, since the feature has no value without authoring (US1) and answering (US2). Within that, the smallest demonstrable slice is T001–T009, T011–T013 (author a question and see it in the builder), then T016–T020 (public answering).

1. Phase 1–2 (migration, normalizer, public-content filter first, service wiring, types, shared view).
2. Phase 3 (editor + builder wiring + i18n), verify in the browser.
3. Phase 4 (check endpoint, security rule, public renderer), verify as a visitor on desktop and phone width, with the Network tab open.
4. Phase 5 (docs, full build, quickstart pass, final `viewContent()` leak audit).
