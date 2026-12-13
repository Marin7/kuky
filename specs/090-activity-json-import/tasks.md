---
description: "Task list for 090 — Import Page Activities from JSON"
---

# Tasks: Import Page Activities from JSON

**Input**: Design documents from `specs/090-activity-json-import/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, contracts/import-format.md, quickstart.md

**Tests**: Included. The plan calls for a pure unit test (`ActivityImportTest`) and an integration test (`ActivityImportIntegrationTest`), like every other block feature in this repo. Integration tests run in CI against Postgres; locally they are skipped.

**Organization**: Tasks are grouped by user story (spec.md: US1 and US2 are P1, US3 and US4 are P2).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 from spec.md

## Path Conventions

- Back end: `back-end/src/main/java/com/kuky/backend/lessons/` (abbreviated `BE/` below), resources `back-end/src/main/resources/activity-import/`, tests `back-end/src/test/java/com/kuky/backend/lessons/` (abbreviated `BT/`)
- Front end: `front-end/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the DTOs and the resource folder that every story uses. There is no migration and no new dependency.

- [X] T001 [P] Create `ImportProblem` record `{String path, String message}` in `back-end/src/main/java/com/kuky/backend/lessons/dto/ImportProblem.java`
- [X] T002 [P] Create `ActivityImportRequest` record `{@NotBlank @Size(max = 200000) String text}` with Spanish validation messages in `back-end/src/main/java/com/kuky/backend/lessons/dto/ActivityImportRequest.java`
- [X] T003 [P] Create `ActivityImportCheckResponse` record `{List<ImportProblem> problems, int blockCount}` in `back-end/src/main/java/com/kuky/backend/lessons/dto/ActivityImportCheckResponse.java`
- [X] T004 [P] Create the empty resource folders `back-end/src/main/resources/activity-import/` and `back-end/src/main/resources/activity-import/examples/` (add a placeholder only if the build needs one; it is removed in US4)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The pure parser skeleton and the transactional service shell that every story builds on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Create the pure class `ActivityImport` in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`. Include:
  - nested records `Plan` (planned blocks in creation order with provisional UUIDs, `activityType`, `activityContent(Map<UUID,UUID> realIds)`, `rows`, `groups`, `blockCount()`) and `PlannedBlock(provisionalId, type, content, parentProvisionalId)`, plus `Result(Plan plan, List<ImportProblem> problems)`;
  - a `Problems` collector capped at 50 entries;
  - `static Result parse(String text)`, which:
    - strips one surrounding Markdown code fence (```` ```json ```` / ```` ``` ````);
    - parses with Jackson, turning a `JsonProcessingException` into one problem at "línea L, columna C";
    - requires a top-level object; refuses a top-level array or an `activities` key with "Pega una sola actividad cada vez.";
    - checks `version == 1` and `format` (absent or `kuky-activity`);
    - checks `kind` ∈ the eight values, mapped to block types as in data-model.md.

  For now it returns the problems or an empty plan.
- [X] T006 Add block parsing to `ActivityImport` in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`:
  - Local `id` is unique, matches `[A-Za-z0-9_-]{1,40}`, and is not `activity`.
  - `type` ∈ BUTTON/TEXT/TEXT_INPUT/GROUP.
  - BUTTON → `ButtonContent.normalize({label,color,size})`.
  - TEXT → plain text converted to a rich-text doc (one paragraph per line, research R7), then `RichTextDocument.normalize` plus the 1–10,000 visible-character check.
  - TEXT_INPUT → `TextInputContent.normalize({label})`.
  - GROUP → `{}`; an optional `title` becomes a planned TEXT child, first in the group.
  - Each `IllegalArgumentException` becomes a problem at `blocks[i]` (or `blocks[i].<field>` when the importer itself detects it).
- [X] T007 Add the default-arrangement helper `defaultRows(kind, …)` to `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`:
  - Rules per research R5: the activity first, then chunks of at most `PageLayout.MAX_PER_ROW`.
  - Shuffle the matching right items and the classify items with `new Random(text.hashCode())`.
  - Category groups go side by side; a group's title text is its child row 0.
- [X] T008 Create `ActivityImportService` (`@Service @Transactional`) in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImportService.java`, with constructor injection of `PageBlockService`, `PageBlockRepository`, `LessonPageRepository` and `LessonRepository`. Add `requireImportablePage(pageId)`:
  - unknown page → `LessonPageNotFoundException`;
  - THEORY lesson → `IllegalArgumentException("Las lecciones de teoría no admiten actividades.")`.

  Add `int roomLeft(pageId)` = `PageBlockService.MAX_BLOCKS − blocks.countByPage(pageId)`. Make `MAX_BLOCKS` package-visible if it isn't already.
- [X] T009 [P] Create `ActivityImportInvalidException extends RuntimeException`, carrying `List<ImportProblem>`, in `back-end/src/main/java/com/kuky/backend/lessons/exception/ActivityImportInvalidException.java`. In `back-end/src/main/java/com/kuky/backend/config/GlobalExceptionHandler.java`, map it to 422 `{"error":"ACTIVITY_IMPORT_INVALID","message":<first problem's path + message>,"problems":[…]}` using `Map<String,Object>`.
- [X] T010 [P] Write the unit tests for the foundation in `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportTest.java`:
  - a code fence is stripped;
  - prose → JSON syntax problem with line and column;
  - array → "una sola actividad";
  - version 2 refused;
  - unknown kind refused;
  - duplicate and malformed ids;
  - button label of 41 characters → problem at `blocks[0]`;
  - TEXT with line breaks → paragraphs, with `**x**` kept literally;
  - group title → TEXT child.

**Checkpoint**: Documents are parsed and blocks normalized; the service shell exists.

---

## Phase 3: User Story 1 - Paste JSON and create a ready activity (Priority: P1) 🎯 MVP

**Goal**: Pasting a valid document for any of the eight kinds into the builder creates the blocks and a playable, fully linked activity at the end of the draft, in the default arrangement or in the explicit rows.

**Independent Test**: Paste a valid 4-pair MATCHING document. The page gains 8 buttons plus a MATCHING block, laid out as left row then shuffled right row, with the activity first. The activity card shows nothing missing and the preview plays it.

### Tests for User Story 1

- [X] T011 [P] [US1] Add one happy-path unit test per kind to `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportTest.java`. Each asserts the stored activity content shape after the provisional ids are swapped (answerIds/correctButtonId, inputId/answers, blanks, itemIds/targets, leftIds/rightIds/pairs, itemIds, categoryIds/items, items with wrong/correction) and the default rows from research R5. Add one MULTI_BLANK test with explicit `layout.rows` that places unlinked TEXT blocks as sentence context ("Yo" · box · "en Madrid"), and one CLASSIFY test checking that each category group's `groups` entry holds only its title text.
- [X] T012 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportIntegrationTest.java`, following the setup pattern of `FindErrorsBlockIntegrationTest`: an admin session, and a regular lesson with a page that already holds one block.
  - Import a MATCHING document → `201`. The returned top-level blocks are the old block first, then the activity, then the rows. The stored links resolve to the new blocks.
  - The page status is `CHANGED`/`DRAFT` and nothing is published.
  - Importing the same text twice creates two independent copies.
  - Explicit rows are honoured.

### Implementation for User Story 1

- [X] T013 [US1] Add reference resolution for all eight kinds to `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`, following the role → allowed-types table in contracts/import-format.md:
  - QUESTION: answers/correct;
  - FILL_ANSWER: input/accepted;
  - MULTI_BLANK: blanks[].input/accepted;
  - DRAG_DROP: items/targets[].input/accepts;
  - MATCHING: left/right/pairs as `[leftId,rightId]`;
  - SORT: order;
  - CLASSIFY: categories/items[].block/category;
  - FIND_ERRORS: items[].block/wrong/correction.

  Map each to the stored field names (data-model.md table) using provisional UUIDs. Copy `prompt`/`explanation`. Refuse each of these, with the problem at its exact path (e.g. `pairs[1][0]`):
  - a block used in two roles;
  - an unused BUTTON or TEXT_INPUT;
  - a GROUP that isn't a CLASSIFY category;
  - an unknown reference. References resolve only against the document's local ids, so a value that is the UUID of an existing block is just an unknown name (FR-013).

  Record unlinked TEXT blocks as *context candidates*; T015 decides whether they're allowed.
- [X] T014 [US1] Add normalization and playability of the activity content to `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`:
  - Call the kind's existing normalizer: `ActivityContent.normalize`, `FillAnswerContent.normalize(c, false)`, `MultiBlankContent.normalize(c, false)`, `LinkedDragDropContent.normalize`, `MatchingContent.normalize`, `SortContent.normalize`, `ClassifyContent.normalize` or `FindErrorsContent.normalize`.
  - Turn an `IllegalArgumentException` / `ActivityFullException` into a problem at `activity`.
  - Then build in-memory `PageBlock` stand-ins (provisional id, page id null, type, normalized content, parent id, row) and require playability with the existing rules: `ActivityContent.isPlayable(content, ActivityContent.existingAnswers(...))`, `FillAnswerContent.isPlayable`, `MultiBlankContent.isPlayable`, `LinkedDragDropContent.isPlayable`, `MatchingContent.isPlayable`, `SortContent.isPlayable`, `ClassifyContent.problems` (one problem per `Problem`, in Spanish) and `FindErrorsContent.isPlayable`. Give each a specific Spanish reason at `activity`.
- [X] T015 [US1] Add explicit-layout handling to `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImport.java`:
  - Translate `layout.rows` from local names to provisional ids, with problems for unknown names at `layout.rows[r][c]`. A `layout.groups` key is ignored like any unknown field; there are no group contents beyond category titles.
  - Require every created top-level block (`activity` and category groups included) exactly once.
  - Build `groups` as each category group → `[[its title text]]`, or empty when it has no title.
  - Run `PageLayout.validate(rows, groups, typeById)`, turning its exception into a problem at `layout`.
  - Context text: an unlinked TEXT (from T013) is allowed only when `layout` is present, since it is then necessarily placed by `rows`. Without `layout`, report "«x» no forma parte de la actividad" at `blocks[i]`.
  - Without `layout`, use `defaultRows` (T007). Finish `Plan` assembly.
- [X] T016 [US1] Implement `List<PageBlockAdminResponse> importActivity(UUID pageId, String text)` in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImportService.java`:
  1. `requireImportablePage`, then `pages.lockPage(pageId)`. Under that lock, capture the page's existing top-level rows and existing group child rows (from `PageBlockRepository.findTopLevel` / `findChildren`) and `roomLeft`. Then `ActivityImport.parse`; if there are problems, throw `ActivityImportInvalidException`.
  2. If `plan.blockCount() > roomLeft` → `PageBlockLimitException`.
  3. Create, through `pageBlockService.create(pageId, type, content, null, parentRealId)`, first the category groups, then their title texts (with `parentId`), then the other blocks. Record provisional → real ids.
  4. Create the activity with `plan.activityContent(realIds)`, so `requireLinks` runs.
  5. Append the new rows and the new groups' title rows (mapped to real ids) to the rows and groups captured in step 1, and call `pageBlockService.applyLayout`.
  6. Return its result.

  Everything runs in the one transaction, so any exception rolls everything back.
- [X] T017 [US1] Create `ActivityImportAdminController` (`@RestController @RequestMapping("/api/v1/admin")`) in `back-end/src/main/java/com/kuky/backend/lessons/controller/ActivityImportAdminController.java` with `POST /lesson-pages/{pageId}/activity-import`. It takes `@Valid @RequestBody ActivityImportRequest`, answers `201` with `service.importActivity(...)`, and only handles requests without `dryRun=true` (the dry run comes in US2).
- [X] T018 [P] [US1] Create `front-end/src/lib/activityImport.ts` with `importActivity(pageId, text): Promise<AdminPageBlock[]>`, using `apiCall` with POST to `/admin/lesson-pages/${pageId}/activity-import`, body `{text}`, and credentials included, in the same style as `lib/pageBlocks.ts`. Export the type `ImportProblem = {path: string; message: string}`.
- [X] T019 [P] [US1] Add the `activityImport.*` Spanish strings to `front-end/src/i18n/locales/es.ts`: button **Importar actividad**, dialog title, textarea label/placeholder, **Crear**, **Cancelar**, success toast, generic error. Add the same keys in Romanian to `front-end/src/i18n/locales/ro.ts`, because `es.ts` types `t()`.
- [X] T020 [US1] Create `ActivityImportDialog` (Shadcn `Dialog` + `Textarea` + buttons) in `front-end/src/components/admin/lessons/ActivityImportDialog.tsx`. Props: `pageId`, `open`, `onOpenChange`, `onImported(blocks)`. Paste the text, then **Crear** calls `importActivity`. On success, close and call `onImported`. On failure, keep the text and show the error message (the detailed list arrives in US2). Disable **Crear** while the request is running or when the text is blank.
- [X] T021 [US1] Wire it into `front-end/src/components/admin/lessons/PageContentEditor.tsx`:
  - Add an **Importar actividad** button next to the "Añadir actividad…" buttons, rendered only when `!isTheory`, and disabled while a block editor has unsaved edits or a layout save is in flight (the same guard as dragging).
  - `onImported` replaces the builder's block list with the returned blocks (or refetches them), so the new blocks and the draft status update without a page reload.

**Checkpoint**: The MVP. Every kind can be imported from valid JSON and works like a hand-made activity.

---

## Phase 4: User Story 2 - Clear rejection of bad JSON, nothing half-created (Priority: P1)

**Goal**: Every problem is listed with its location and a Spanish reason; nothing is created; the text stays editable. A **Revisar** dry run checks without writing.

**Independent Test**: Paste a document with three mistakes (an unknown reference, a 41-character label, a QUESTION without `correct`). **Revisar** lists all three with their paths, the page is unchanged, and after fixing the text in place the import succeeds.

### Tests for User Story 2

- [X] T022 [P] [US2] Add multi-error unit tests to `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportTest.java`:
  - three independent mistakes → three problems with the exact paths;
  - non-playable cases per kind (QUESTION with 1 answer, CLASSIFY with an unused category, FIND_ERRORS with no wrong item, MATCHING with an unpaired left item) → a problem at `activity`;
  - an unused BUTTON or TEXT_INPUT → problem at `blocks[i]`; an unlinked TEXT without `layout` → problem, but with `layout.rows` placing it → no problem; a GROUP that isn't a category → problem;
  - more than 50 mistakes → capped at 50;
  - text over 200,000 characters → a size problem.
- [X] T023 [P] [US2] Add failure cases to `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportIntegrationTest.java`:
  - an invalid document → `422 ACTIVITY_IMPORT_INVALID` with `problems`, and the page's blocks and draft flag are unchanged;
  - a theory lesson page → `422 VALIDATION_ERROR`;
  - a QUESTION whose `answers` contains the UUID of a block already on the page (or on another page) → `422 ACTIVITY_IMPORT_INVALID` with "no es un bloque del documento" at that path; the existing block is unchanged and linked to nothing (FR-013);
  - a page with 95 blocks and a 9-block document → `409 LESSON_PAGE_BLOCK_LIMIT_REACHED`, with nothing created;
  - `?dryRun=true` with a valid document → `200 {problems: [], blockCount}` and no rows written;
  - `?dryRun=true` with an invalid document → `200` with the problems;
  - `?dryRun=true` on a theory page or with too little room → the problem appears at path `$`;
  - a blank `text` → `400`.

### Implementation for User Story 2

- [X] T024 [US2] Implement `ActivityImportCheckResponse check(UUID pageId, String text)` in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImportService.java`. Mark it `@Transactional(readOnly = true)`. It parses, then adds a `$` problem for a theory page or for `blockCount > roomLeft`, and returns the problems and `blockCount` (`0` when unreadable). It writes nothing; an unknown page still → 404.
- [X] T025 [US2] In `back-end/src/main/java/com/kuky/backend/lessons/controller/ActivityImportAdminController.java`, add `@RequestParam(defaultValue = "false") boolean dryRun`: when true, answer `200 service.check(...)`, otherwise keep the import.
- [X] T026 [P] [US2] Add `checkActivityImport(pageId, text): Promise<{problems: ImportProblem[]; blockCount: number}>` (with `?dryRun=true`) to `front-end/src/lib/activityImport.ts`. Make `importActivity` read the `problems` array from a 422 `ACTIVITY_IMPORT_INVALID` body and expose it on the thrown error, checking how `lib/api.ts` surfaces error bodies and extending it minimally if needed.
- [X] T027 [P] [US2] Create `ImportProblemList` in `front-end/src/components/admin/lessons/ImportProblemList.tsx`: a `role="alert"` list showing each problem as a monospace path followed by its message, with the count in the heading ("Se encontraron N problemas") and a **Copiar problemas** button that copies the list as plain text, for pasting back to Claude.
- [X] T028 [US2] Extend `front-end/src/components/admin/lessons/ActivityImportDialog.tsx`:
  - Add a **Revisar** step that calls `checkActivityImport`; show `ImportProblemList` when there are problems. **Crear** is enabled only after a clean check of the current text, and editing the text resets that check.
  - A 422 from **Crear** also shows the list.
  - Do a quick client-side `JSON.parse` (after stripping a code fence) only to give instant feedback while typing; the server stays authoritative.
  - Keep the text after any failure.
- [X] T029 [P] [US2] Add the problem-list and validation strings to `front-end/src/i18n/locales/es.ts` and `front-end/src/i18n/locales/ro.ts`: **Revisar**, problem heading, **Copiar problemas**, "Pega una sola actividad cada vez", "El texto no es JSON válido".

**Checkpoint**: Bad input is explained precisely and never leaves partial content.

---

## Phase 5: User Story 3 - Preview before creating (Priority: P2)

**Goal**: After a clean check, the teacher sees a readable summary — kind, instruction, block/row count and the answer key — before **Crear**.

**Independent Test**: Paste a valid QUESTION document and press **Revisar**. The summary shows the prompt, the answers and which one is right. Going back, changing `correct` and checking again updates the summary.

- [X] T030 [P] [US3] Add the pure function `summarizeImport(doc: unknown): ImportSummary | null` to `front-end/src/lib/activityImport.ts`. It is called only after a clean server check. It returns the kind label, prompt, explanation and block count, and per kind a list of readable lines resolved from local ids to labels/texts:
  - QUESTION: answers with ✓ on the correct one;
  - FILL_ANSWER: the accepted answers;
  - MULTI_BLANK: each blank's answers;
  - DRAG_DROP: each target ← its accepted items;
  - MATCHING: left ↔ right pairs, plus distractors;
  - SORT: the numbered correct order;
  - CLASSIFY: each category and its items;
  - FIND_ERRORS: the items, wrong ones tagged with their correction.

  It also reports whether an explicit layout is used.
- [X] T031 [P] [US3] Create `ActivityImportSummary` in `front-end/src/components/admin/lessons/ActivityImportSummary.tsx`. It renders an `ImportSummary`: kind badge, instruction, "Se crearán N bloques al final de la página", the answer-key lines, the explanation, and a note that pictures/audio can be added afterwards.
- [X] T032 [US3] In `front-end/src/components/admin/lessons/ActivityImportDialog.tsx`, show `ActivityImportSummary` after a clean **Revisar**, with **Volver a editar** (returns to the textarea, keeping the text) and **Crear**. Add the summary strings and per-kind labels to `front-end/src/i18n/locales/es.ts` and `ro.ts`.

**Checkpoint**: Teachers can verify the answer key before anything is written.

---

## Phase 6: User Story 4 - Instructions to give Claude (Priority: P2)

**Goal**: **Copiar instrucciones para Claude** copies a complete format description with limits that match the validator, and eight examples that import as-is.

**Independent Test**: Copy the instructions, then paste each of their eight examples into the dialog: each one checks clean and imports.

### Tests for User Story 4

- [X] T033 [P] [US4] Add to `back-end/src/test/java/com/kuky/backend/lessons/ActivityImportIntegrationTest.java`:
  - `GET /api/v1/admin/activity-import/instructions` → `200 text/plain` with no `{{` left. It contains every limit value from the content classes, e.g. `ActivityContent` 4 answers, `MatchingContent` 10, `ClassifyContent` 6/10, `FindErrorsContent` 20.
  - A non-admin → 403.
  - For each of the eight files in `activity-import/examples/`, importing it into a fresh regular page → `201`, and the created activity is playable (it appears in the public lesson after publishing, or `isPlayable` holds on the stored blocks).

### Implementation for User Story 4

- [X] T034 [P] [US4] Write the eight example documents, one per kind, valid under contracts/import-format.md, in natural Spanish teaching content with Romanian translations where fitting, and using the default layout except `multi-blank.json`, which builds "Yo ___ en Madrid. Tú ___ en Bucarest." as rows of TEXT, TEXT_INPUT, TEXT with `layout.rows` (the TEXT pieces stay unlinked sentence context). The files go in `back-end/src/main/resources/activity-import/examples/`: `question.json`, `fill-answer.json`, `multi-blank.json`, `drag-drop.json`, `matching.json`, `sort.json`, `classify.json`, `find-errors.json`.
- [X] T035 [P] [US4] Write the template `back-end/src/main/resources/activity-import/instructions.md`, in Spanish, addressed to Claude. It covers:
  - the purpose;
  - "answer with ONLY one JSON object, no prose";
  - the top-level fields;
  - the block types and their limits, as `{{PLACEHOLDER}}` tokens;
  - each kind's fields and rules;
  - layout (optional, with the default described; only with explicit rows may unlinked plain-text pieces be added as sentence context; groups only as classify categories);
  - plain text only;
  - no pictures or audio;
  - an `{{EXAMPLES}}` slot.
- [X] T036 [US4] Create `ActivityImportInstructions` (`@Component`) in `back-end/src/main/java/com/kuky/backend/lessons/service/ActivityImportInstructions.java`. It loads the template and the examples once from the classpath (UTF-8) and replaces the placeholders with the real constants. Make any constants that are `private` package-visible or public in `ButtonContent`, `TextInputContent`, `ActivityContent`, `FillAnswerContent`, `MultiBlankContent`, `LinkedDragDropContent`, `MatchingContent`, `SortContent`, `ClassifyContent`, `FindErrorsContent`, `PageLayout` and `PageBlockService`. Expose `String text()`.
- [X] T037 [US4] Add `GET /activity-import/instructions` (`produces = "text/plain;charset=UTF-8"`) to `back-end/src/main/java/com/kuky/backend/lessons/controller/ActivityImportAdminController.java`, returning `instructions.text()`.
- [X] T038 [P] [US4] Add `fetchActivityImportInstructions(): Promise<string>` to `front-end/src/lib/activityImport.ts`, reading the response as text, not JSON (extend `apiCall` or use the same base URL helper with `credentials: 'include'`).
- [X] T039 [US4] In `front-end/src/components/admin/lessons/ActivityImportDialog.tsx`, add **Copiar instrucciones para Claude**. It fetches the text and calls `navigator.clipboard.writeText` inside the click handler (SSR-safe), then shows a toast "Instrucciones copiadas" or an error, with a one-line hint on how to use them. Add the strings to `front-end/src/i18n/locales/es.ts` and `ro.ts`.

**Checkpoint**: Claude can be briefed in one click, and the examples are proven to import.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T040 [P] Document the feature in `CLAUDE.md`: a **Activity import** bullet under "Key implementation notes" (format `kuky-activity` v1, one activity per paste, plain text only, default vs explicit layout, server-side validation reusing the normalizers and playability rules, the dry run, atomic import through `PageBlockService.create` + `applyLayout`, instructions built from resources and constants, the `ACTIVITY_IMPORT_INVALID` code), and mention **Importar actividad** in the `/panel` row of "Current pages".
- [X] T041 [P] Add `ACTIVITY_IMPORT_INVALID` (422, with `problems`) to the project's error-code list in `contracts/api.md`, if that file exists at the repo root; otherwise in the existing error-code section referenced from `CLAUDE.md`.
- [X] T042 Run `./gradlew build` in `back-end/`, and `npm run lint`, `npm run format` and `npm run build` in `front-end/`. Fix any findings.
- [X] T043 Verify in the browser, following `specs/090-activity-json-import/quickstart.md` scenarios 1–10 (constitution: UI changes verified in a running browser): each kind imports and plays in the preview; the problem list; fence tolerance; refusing two activities; the button hidden on theory pages; the block limit; the learner view after publishing.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: needs Phase 1; blocks every story.
- **US1 (Phase 3)**: needs Phase 2. It is the MVP.
- **US2 (Phase 4)**: needs Phase 2. Its back end (T024–T025) only needs T005–T009, but the dialog changes (T028) extend the US1 dialog (T020), so do US1 first.
- **US3 (Phase 5)**: needs the US2 **Revisar** step (T028).
- **US4 (Phase 6)**: its back end (T034–T037) needs only Phase 2 plus the US1 parser (T013–T015) for the examples to import. Its front end (T039) needs the dialog (T020).
- **Polish (Phase 7)**: after the desired stories.

### Within Each Story

- Tests are written alongside the code and must fail before the implementation lands.
- In US1: parser (T013 → T014 → T015), then service (T016), then controller (T017), then the front end (T018–T021).

### Parallel Opportunities

- T001–T004 all run in parallel.
- T009 and T010 run in parallel with T006–T008.
- In US1, T011, T012, T018 and T019 run in parallel with the parser work.
- In US2, T022, T023, T026, T027 and T029 run in parallel.
- In US3, T030 and T031 run in parallel.
- In US4, T033, T034, T035 and T038 run in parallel; T036 → T037 run in sequence.
- T040 and T041 run in parallel.

---

## Parallel Example: User Story 1

```text
Parallel group (after Phase 2):
  T011 unit tests per kind          (BT/ActivityImportTest.java)
  T012 integration happy path       (BT/ActivityImportIntegrationTest.java)
  T018 front-end API module         (front-end/src/lib/activityImport.ts)
  T019 Spanish/Romanian strings     (front-end/src/i18n/locales/es.ts, ro.ts)
Sequential: T013 → T014 → T015 → T016 → T017 → T020 → T021
```

## Parallel Example: User Story 4

```text
Parallel: T034 examples, T035 instructions template, T033 integration tests, T038 front-end fetch
Then:     T036 instructions assembler → T037 endpoint → T039 copy button
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 + Phase 2.
2. Phase 3 (US1): **stop and validate**. Import a hand-written document of each kind on the local back end and play each in the preview.

### Incremental Delivery

1. US1: valid documents create activities (MVP, usable with hand-checked JSON).
2. US2: precise problem lists and the dry run. Required before using the importer on production, because Claude's output will sometimes be wrong.
3. US3: the readable answer-key summary.
4. US4: one-click instructions for Claude, with proven examples.
5. Polish: docs, build, browser verification.

### Notes

- No migration; never publish; one activity per paste; plain text only.
- Never duplicate a content rule in the importer: call the existing normalizer and playability check and map its message to a path.
- Commit after each phase.
