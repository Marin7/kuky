---

description: "Task list for the Multi-Blank Activity Block"
---

# Tasks: Multi-Blank Activity Block

> **Revised 2026-12-06**: the block was reworked to link existing `TEXT_INPUT` blocks as blanks (like the other activities) instead of owning a `___` passage. Where this document mentions the passage, gaps or `alignBlanks`, read: linked text boxes (`blanks[].inputId`), `MultiBlankContext`/`LinkedBlankBox`, `blankIds`. See [data-model.md](data-model.md), [contracts/api.md](contracts/api.md) and the `CLAUDE.md` bullet.

**Input**: Design documents from `/specs/076-multi-blank-page-block/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end unit tests are included because the plan's Testing section lists them and the sibling blocks have them; the integration test runs in CI only (CLAUDE.md). No front-end test suite exists, so the front-end is verified manually per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root. `J` = `back-end/src/main/java/com/kuky/backend/lessons`, `T` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (authoring), US2 (visitor), US3 (builder preview)

---

## Phase 1: Setup

- [x] T001 Add `back-end/src/main/resources/db/migration/V55__multi_blank_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (types `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP, ACTIVITY, FILL_ANSWER, DRAG_DROP_LINKED, MULTI_BLANK`) and `lesson_page_blocks_group_no_nesting_check` (add `MULTI_BLANK` to the non-nestable list), following `V54__drop_true_false_blocks.sql` (no data check needed)

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the pure content model and the shared constants every story uses.

- [x] T002 Create `J/service/MultiBlankContent.java` (pure, no Spring, like `FillAnswerContent`): constants `MAX_PROMPT_LENGTH=1000`, `MAX_BLANKS=10`, `MAX_ACCEPTED_PER_BLANK` (use `ExerciseStructureLimits.MAX_ACCEPTED_PER_BLANK`), `MAX_ANSWER_LENGTH=100`, `MAX_EXPLANATION_LENGTH=300`; `normalize(JsonNode content, boolean allowIncomplete)` rebuilding exactly `{prompt, blanks:[{acceptedAnswers}], explanation}` per [data-model.md](data-model.md) (gap count via `BlankPassageParser.countBlanks`, `blanks.size` must equal it, answers trimmed/whitespace-collapsed/de-duplicated by `FillAnswerContent.matchKey`, 422 messages via `IllegalArgumentException` in Spanish like siblings); `isPlayable(JsonNode content)`; `check(JsonNode content, List<String> typed)` returning per-gap `boolean[]` (typed null/blank/over 500 chars ⇒ false, match via `FillAnswerContent.matchKey`); `explanation(JsonNode)`
- [x] T003 [P] Create `T/MultiBlankContentTest.java` (pure JUnit): normalize keeps whitelist shape and drops extra fields; rejects 0 gaps, 11 gaps, passage > 1,000, blanks/gap count mismatch, empty answer list, answer > 100, > 10 answers, explanation > 300; draft (`allowIncomplete=true`) accepts empty; de-dup by case/space; `___`/`____`/`__` gap rule; `isPlayable`; `check` for case, extra spaces, accents significant, empty and > 500-char typed
- [x] T004 [P] Add the front-end mirror in `FE/lib/pageBlocks.ts`: `MULTI_BLANK_PROMPT_MAX_LENGTH=1000`, `MULTI_BLANK_MAX_BLANKS=10`, `MULTI_BLANK_MAX_ACCEPTED=10` (equal to `MAX_ACCEPTED_PER_BLANK` in `lib/exerciseLimits.ts`), `MULTI_BLANK_ANSWER_MAX_LENGTH=100`, `MULTI_BLANK_EXPLANATION_MAX_LENGTH=300`; types `MultiBlankPublicContent {prompt}`, `MultiBlankContent` (admin shape), `MultiBlankBlock`, `AdminMultiBlankBlock` added to the block unions; `DEFAULT_MULTI_BLANK` (empty draft); `alignBlanks(prompt, blanks)` helper that resizes `blanks` to `countBlanks(prompt)` by position (reuse `countBlanks` from `lib/blankTokens.ts`); reuse the existing `normalizeAnswer`

**Checkpoint**: content model and constants ready.

---

## Phase 3: User Story 1 - Teacher adds a multi-blank passage (Priority: P1) 🎯 MVP

**Goal**: a teacher can create, edit, arrange and delete the block in the page builder.

**Independent Test**: `quickstart.md` §1 — create, edit, reload, over-limit refusals, row/group/theory rules.

### Back-end

- [x] T005 [US1] In `J/service/PageBlockService.java`: add `TYPE_MULTI_BLANK = "MULTI_BLANK"`; in `normalizeContent` route it to `MultiBlankContent.normalize(content, allowEmptyAnswers)`; in `create` reject `parentId != null` (422, "solo puede estar en la página, no dentro de un grupo") and `imageId`; no `requireLinks` (it links nothing); confirm `update`, delete and the layout paths need no other change (it is not in the link-cleanup loop)
- [x] T006 [P] [US1] In `J/service/PageLayout.java` add `"MULTI_BLANK"` to the child types refused inside a group (next to `"FILL_ANSWER"`), and confirm `J/service/TheoryBlocks.java` already refuses it (whitelist TEXT/IMAGE/GROUP)
- [x] T007 [P] [US1] Extend `T/PageLayoutTest.java` (MULTI_BLANK in a group → 422) and `T/TheoryBlocksTest.java` (MULTI_BLANK not allowed on theory pages, top level or in a group)
- [x] T008 [US1] Create `T/MultiBlankBlockIntegrationTest.java` modelled on `FillAnswerBlockIntegrationTest` (CI Postgres only): create draft → update with full content → admin GET returns full content; create with `parentId` → 422; create on theory lesson → 422; update with 0/11 gaps or missing answers → 422; block-limit applies; deleting the block leaves siblings untouched

### Front-end

- [x] T009 [P] [US1] In `FE/lib/pageBlocks.ts` add `createMultiBlankBlock(pageId, content = DEFAULT_MULTI_BLANK)` and `updateMultiBlankBlock(id, content)` (same endpoints as `createFillAnswerBlock`/`updateFillAnswerBlock`)
- [x] T010 [P] [US1] In `FE/lib/pageLayout.ts` add `MULTI_BLANK` to wherever the non-groupable ids are decided (`Arrangement.noGroup` callers in `PageContentEditor.tsx`; grep `noGroup` for the list of types)
- [x] T011 [P] [US1] Create `FE/components/admin/lessons/MultiBlankEditor.tsx`: passage textarea (counter/limit), per-gap accepted-answer lists generated from `countBlanks(prompt)` (add/remove answer, max 10, max 100 chars, as `MultiBlankEditor` of homework does but without the homework-specific props), explanation field, live "n/10 huecos" with an error when over 10 or 0 gaps on save, `alignBlanks` on every passage change; save/cancel like `FillAnswerEditor.tsx`
- [x] T012 [P] [US1] Create `FE/components/admin/lessons/MultiBlankBlockCard.tsx` (summary: passage excerpt, gap count, what is missing, e.g. "el hueco 2 no tiene respuesta"; edit/delete via the shared block card chrome, like `FillAnswerBlockCard.tsx`)
- [x] T013 [US1] Wire it into `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de huecos** button (top level only; hidden for theory lessons through the same `lessonKind` condition as the other activity buttons), `addMultiBlank` creating the draft and opening the editor, save handler using `updateMultiBlankBlock`, render the card, mark it non-groupable (T010)
- [x] T014 [P] [US1] Add Spanish, English and Romanian strings for the editor, card and add button (`admin.lessons.*` keys next to `fillAnswer*`) in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: teacher can author and persist the block; quickstart §1 passes.

---

## Phase 4: User Story 2 - Visitor fills in and checks (Priority: P1)

**Goal**: visitors see inline inputs, check on the server, get per-gap feedback; answers never leak.

**Independent Test**: `quickstart.md` §2.

### Back-end

- [x] T015 [P] [US2] In `J/model/PageBlock.java` `publicContent()`: treat `MULTI_BLANK` like the other activities (return only `{prompt}`)
- [x] T016 [P] [US2] Extend `J/dto/CheckAnswerRequest.java` with `List<String> answers` and `J/dto/CheckAnswerResponse.java` with `List<Boolean> results` (stays `NON_NULL`; update the existing constructor call sites in `PageBlockService.java` and the controller to pass `null`); update `J/controller/LessonBlockCheckController.java` to pass `answers` through
- [x] T017 [US2] In `J/service/PageBlockService.java` `check(...)`: add the `answers` parameter and a `MULTI_BLANK` branch — 404 (`PageBlockNotFoundException`) if not playable, 422 if `answers` is null or its length ≠ gap count, else `MultiBlankContent.check` → `correct = all`, `results`, explanation only when all right; `reveal` keeps answering 404 for this type
- [x] T018 [US2] In `J/service/LessonPageService.java` `getLessonView`: add `MULTI_BLANK` to the block loop so a non-playable one is added to `hiddenActivities` (omitted from the public response)
- [x] T019 [P] [US2] Extend `T/PageBlockPublicContentTest.java`: public content of a MULTI_BLANK is exactly `{prompt}` (no `blanks`, no `explanation`)
- [x] T020 [US2] Extend `T/MultiBlankBlockIntegrationTest.java`: public lesson shows a playable block with only `{prompt}` and omits a non-playable one; `check` right/wrong/mixed with `results`, explanation only when all right; wrong length → 422; non-playable / other type → 404; typed > 500 → gap false; signed-out caller allowed; `reveal` → 404

### Front-end

- [x] T021 [P] [US2] In `FE/lib/pageBlocks.ts` add `checkMultiBlank(blockId, answers)` (POST `/lesson-page-blocks/{id}/check` with `{answers}` → `{correct, results, explanation?}`) and a local variant `checkMultiBlankLocal(content, answers)` for the builder preview using `normalizeAnswer`
- [x] T022 [US2] Create `FE/components/lessons/MultiBlankBlockView.tsx`: split the passage with `splitPromptSegments` (`whitespace-pre-wrap`, text via React nodes only), one `Input` per gap with `aria-label` "Hueco {n} de {total}", **Comprobar** (Enter in an input also checks), per-gap right/wrong ring + overall feedback + explanation, wrong gaps editable and retry unlimited, all right → inputs locked; takes a `check` callback prop so the builder can reuse it; no persistence
- [x] T023 [US2] Register `MULTI_BLANK` in `FE/components/lessons/BlockRenderer.tsx` (public rendering with `checkMultiBlank`) and include the block in the public `Block` union rendering
- [x] T024 [P] [US2] Add visitor strings (button, feedback, aria labels) in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: full end-to-end flow works; quickstart §2 passes (including the no-leak check).

---

## Phase 5: User Story 3 - Builder try-it preview (Priority: P2)

**Goal**: teacher can try the block in the builder, with a clear list of what is missing.

**Independent Test**: `quickstart.md` §3.

- [x] T025 [US3] Create `FE/components/admin/lessons/MultiBlankPreview.tsx`: wraps `MultiBlankBlockView` with `check` = `checkMultiBlankLocal` over the admin content (mirrors `FillAnswerPreview.tsx`)
- [x] T026 [US3] Show the preview inside `MultiBlankBlockCard.tsx` (collapsed by default) and make the "missing" lines (no gaps, gap without answer, over 10 gaps) accurate and localized
- [x] T027 [P] [US3] Add preview/missing strings in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: preview matches public behaviour; quickstart §3 passes.

---

## Phase 6: Polish & Cross-Cutting

- [x] T028 [P] Document the block in `CLAUDE.md`: new "**Multi-blank activity**" bullet under Key implementation notes (type `MULTI_BLANK`, V55, content shape, limits mirrored in `lib/pageBlocks.ts`, check request/response extension, public content `{prompt}`, non-playable omitted, top-level only, theory-lesson exclusion) and mention it in the `/lecciones/{id}` and `/panel` rows of the pages table
- [x] T029 Run `./gradlew test` (unit tests) and `./gradlew build` in `back-end/`, `npm run lint` and `npm run build` in `front-end/`; fix findings
- [x] T030 Run `quickstart.md` §1–§3 in the browser (built-in browser pane, local profile), including phone width for the passage layout, and confirm the regression line (homework MULTI_BLANK and FILL_ANSWER unchanged)

---

## Dependencies & Execution Order

- **Phase 1 → Phase 2 → stories**. T002 blocks T005, T015–T017; T004 blocks all front-end tasks.
- **US1** and **US2** are independent after Phase 2 in terms of code, but US2's public rendering is only testable once US1 can create a block (use the API directly to test US2 first if needed).
- **US3** depends on US1's card/editor (T012) and US2's view (T022).
- Within back-end US2: T016 → T017 → T020; T015/T019 parallel.
- T013 depends on T009–T012; T023 depends on T021–T022.

## Parallel Opportunities

- After T002: T003, T004, T006, T007 together.
- US1 front-end: T009, T010, T011, T012, T014 together (then T013).
- US2: T015, T016, T019, T021, T024 together; then T017 → T018 → T020, and T022 → T023.
- Back-end and front-end tracks of each story can run side by side (different files).

## Implementation Strategy

- **MVP**: Phase 1–2 plus US1 and US2 together (authoring without playing is not useful on its own); US3 is an increment.
- Deliver order: migration + content model → back-end US1/US2 with tests → front-end editor → visitor view → preview → docs and full verification.
- Keep server and front-end limits identical (`MULTI_BLANK_*`), as with the other blocks.
