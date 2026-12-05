---

description: "Task list for Lesson Page Text Inputs"
---

# Tasks: Lesson Page Text Inputs

**Input**: Design documents from `/specs/067-lesson-text-inputs/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus a pure unit test for the content normalizer, which runs locally. No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`). Builds on specs 062–065 and mirrors spec 064 (buttons): blocks already exist in `BE/lessons/` and `FE/components/admin/lessons/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher adds/edits/arranges/removes text inputs in the page builder (P1), US2 = visitors see and type into the text inputs on the lesson page (P1)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V43__lesson_page_text_input_blocks.sql` per [data-model.md](data-model.md): `ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;` then re-add it as `CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT'))`. Nothing else (V42 is the latest existing migration; `type` is `VARCHAR(20)`, `TEXT_INPUT` fits; the V40 image check already keeps `image_id` NULL).

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create `BE/lessons/service/TextInputContent.java`: pure static helper (no Spring, mirror `ButtonContent.java`), constant `MAX_LABEL_LENGTH = 100`, `static JsonNode normalize(JsonNode content)` returning a new `ObjectNode` with exactly `label`: missing/null/non-textual label → `""`; control characters removed, `\n\r\t` → space, trimmed; longer than 100 → `IllegalArgumentException("La etiqueta no puede superar los 100 caracteres.")`; unknown extra keys dropped. Empty label is valid.
- [X] T003 [P] Create pure unit test `back-end/src/test/java/com/kuky/backend/lessons/TextInputContentTest.java` (no DB): valid label round-trips; missing/null/empty/whitespace-only label → `""`; label trimmed and control chars stripped; 100 chars accepted, 101 rejected; extra keys dropped; markup like `<b>x</b>` kept verbatim as text (depends on T002)
- [X] T004 Wire the type into `BE/lessons/service/PageBlockService.java`: add `static final String TYPE_TEXT_INPUT = "TEXT_INPUT";` and a branch in `normalizeContent` calling `TextInputContent.normalize(content)`; verify the existing `imageId != null` guards in create/update already reject an image on a non-IMAGE block, and that new blocks append as their own row; `PageBlock.viewContent()` needs no change (depends on T002)
- [X] T005 [P] Extend `FE/lib/pageBlocks.ts`: add `TextInputBlockContent {label: string}`, `TextInputBlock` (`type: "TEXT_INPUT"`) and `AdminTextInputBlock`; extend the `PageBlock`/`AdminPageBlock` unions; export `TEXT_INPUT_LABEL_MAX_LENGTH = 100`, `TEXT_INPUT_ANSWER_MAX_LENGTH = 2000`, `DEFAULT_TEXT_INPUT: TextInputBlockContent = {label: ""}`; add `createTextInputBlock(pageId, content = DEFAULT_TEXT_INPUT)` (POST `{type:"TEXT_INPUT", content}`) and `updateTextInputBlock(id, content)` (PUT `{content}`) using the existing `apiCall`; add cross-reference comment with `TextInputContent.java` (limit 100 mirrored)
- [X] T006 [P] Create `FE/components/lessons/TextInputBlockView.tsx` (named export, props `{content: TextInputBlockContent}`): `useId` + `useState("")`; wrapper `div.my-6` containing, when `content.label` is non-empty, a `<label htmlFor>` rendering the label as a plain React text child, then a Shadcn `Input` (`type="text"`, `maxLength={TEXT_INPUT_ANSWER_MAX_LENGTH}`, controlled by the local state, full width/`min-w-0` so it fits in 1–3 column rows); **no** `<form>`, no submit/Enter/blur handlers, no network call, no persistence; when the label is empty give the input `aria-label={t("pageBlocks.textInputAnswerAria")}`; SSR-safe (no client-only APIs at render). Shared by the public page and the builder preview (research D3, D5)

**Checkpoint**: the type is accepted end to end and the shared visual component exists.

---

## Phase 3: User Story 1 — Teacher adds a text input to a lesson page (Priority: P1)

**Goal**: In the page builder the teacher can add a text input block, edit its optional label with a live preview, arrange/move it (including side by side), and delete it; limits and validation hold; non-teachers are refused.

**Independent Test**: Quickstart §2 — add a text input, set a label, save, reload (persists), move it into a row, delete, hit the 30-block limit, enter a 101-character label.

### Tests for User Story 1

- [X] T007 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/TextInputBlockIntegrationTest.java` (copy setup/cleanup/helpers of `ButtonBlockIntegrationTest`): create returns 201 with normalized `{label}` and appended as its own row; empty label accepted; update replaces the label; 101-char label → 422 `VALIDATION_ERROR` and stored data unchanged; `imageId` on a TEXT_INPUT → 422; 31st block of mixed types → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`; layout (`PUT …/blocks/layout`) placing a TEXT_INPUT beside a TEXT block keeps each block's content; delete compacts rows/order; student and signed-out callers get 403/401 on create/update/layout/delete (FR-008)

### Implementation for User Story 1

- [X] T008 [P] [US1] Create `FE/components/admin/lessons/TextInputBlockEditor.tsx` modelled on `ButtonBlockEditor.tsx` (props `initial`, `saving`, `error`, `onSave(value)`, `onCancel`, `onDirtyChange`): optional label `Input` (`maxLength` 100, character counter via `pageBlocks.characters`), live preview using `TextInputBlockView` with the current draft label, dirty tracking + cleanup effect identical to `ButtonBlockEditor`; empty label is allowed
- [X] T009 [US1] Wire text inputs into `FE/components/admin/lessons/PageContentEditor.tsx`: import `createTextInputBlock`, `updateTextInputBlock`, `TextInputBlockEditor`, `TextInputBlockView`; add `addTextInput` (like `addButton`: `createTextInputBlock(pageId)` → `load()` → `startEditing(block.id)`, errors through `errorMessage`); add an **Añadir cuadro de texto** `Button` (variant outline, `disabled={busy || atLimit}`, lucide `TextCursorInput` icon) next to the button action; add `saveTextInput(value)` mirroring `saveButton`; extend block rendering with a `TEXT_INPUT` branch (editing → `TextInputBlockEditor`, else `TextInputBlockView`) so the existing ternary still narrows `TextBlockEditor`/`RichTextDocument` to TEXT blocks only; make sure drag/move controls apply to it like other blocks (depends on T005, T006, T008)
- [X] T010 [P] [US1] Add i18n strings under `pageBlocks` in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts` (same key shape in all three): `addTextInput`, `textInputLabelLabel`, `textInputLabelHelp`, `textInputPreview`, `textInputAnswerAria` (generic "Respuesta"), plus any block-type name used in the delete-confirmation/block summary (check how `addButton`/button names are used and follow suit)
- [ ] T011 [US1] Verify in the running app (constitution workflow rule): start back-end (`local` profile) + `npm run dev`, then walk Quickstart §2 on `/panel/paginas/{pageId}` — add, live-preview the label, save/reload, 101-character error, drag beside another block and use move buttons, delete with confirmation, limit at 30; check the browser console for errors and capture a screenshot (depends on T001, T004, T007, T009, T010)

**Checkpoint**: User Story 1 is fully functional and testable on its own.

---

## Phase 4: User Story 2 — Visitors can type into the text inputs (Priority: P1)

**Goal**: Any visitor sees each text input at its position with its label and can type into it; nothing is sent, saved or checked; pages without inputs are unchanged.

**Independent Test**: Quickstart §3 — signed-out visitor, page with a text block and two inputs; type, Enter, paste multi-line, reload, phone width; no network requests while typing.

### Tests for User Story 2

- [X] T012 [P] [US2] Extend `TextInputBlockIntegrationTest.java` (same file as T007): public `GET /api/v1/lessons/{id}` as a signed-out caller returns the block as `{id, type:"TEXT_INPUT", row, content:{label}}` in position among other blocks; a page without text inputs returns the same shape as before; after the teacher updates the label the next public read shows it (US2-7)

### Implementation for User Story 2

- [X] T013 [US2] Add the `TEXT_INPUT` branch to `FE/components/lessons/BlockRenderer.tsx`: `if (block.type === "TEXT_INPUT") return <TextInputBlockView content={block.content} />;` (depends on T006); confirm `rowGrid`/multi-block rows render it without overflow
- [ ] T014 [US2] Verify in the running app as a signed-out visitor on `/lecciones/{lessonId}?pagina=N` (Quickstart §3): positions/labels correct, typing works independently per box, Enter does nothing, pasted line breaks flattened, 2,000-character cap, reload clears boxes without error, no network requests while typing, phone viewport (`resize_window` mobile) with an input in a 3-block row fits without horizontal scroll, labelled/unlabelled accessible names, a page without inputs unchanged; reset the viewport to desktop afterwards (depends on T013, T011)

**Checkpoint**: Both user stories work independently and together.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T015 [P] Update `CLAUDE.md`: add a **Page text inputs** bullet after **Page buttons** in "Key implementation notes → Back-end" (`TEXT_INPUT` block type in `lesson_page_blocks`, V43, content `{label}` ≤ 100 optional, `TextInputContent.normalize` whitelist, single-line only, visitor text is client-state only — never sent/stored, 2,000-char cap, `TextInputBlockView` shared by public page and builder preview; see `specs/067-lesson-text-inputs/`), mention text inputs in the `/lecciones/{id}` and `/panel` rows of "Current pages" and in the page-builder sentence ("text, images and buttons" → "text, images, buttons and text inputs"); keep the SPECKIT plan pointer
- [X] T016 Run `npm run lint && npm run format && npm run build` in `front-end/` and `./gradlew build` in `back-end/` (integration tests skip locally; `TextInputContentTest` must pass); fix any findings
- [ ] T017 Run the full [quickstart.md](quickstart.md) once more end to end and confirm every scenario's expected outcome

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001) → Foundational (T002–T006) → US1 (T007–T011) → US2 (T012–T014) → Polish (T015–T017).
- US2's implementation (T013) only needs the foundational `TextInputBlockView` (T006), so it can be coded in parallel with US1; its browser check (T014) needs a text input created through US1 (or via API).

### Task-level dependencies

- T003 → T002; T004 → T002; T009 → T005, T006, T008; T011 → T001, T004, T007, T009, T010; T013 → T006; T014 → T013, T011.
- Adding `TextInputBlock` to the `PageBlock`/`AdminPageBlock` unions (T005) makes `PageContentEditor.tsx` and `BlockRenderer.tsx` fail type-checking until T009/T013 add their branches, so land T005, T009 and T013 together.

### Parallel opportunities

- After T001: T002, T005, T006 in parallel (different files); then T003 and T004 in parallel.
- In US1: T007 (test), T008 (editor), T010 (i18n) in parallel; T009 after T008.
- T012 can be written while T008–T010 are in progress.

## Implementation Strategy

**MVP = User Story 1 plus T013** (the single `BlockRenderer` branch): once the teacher can create text inputs and the public renderer shows them, the feature is demonstrable. Then T012/T014 lock down public behavior and Polish closes out documentation and the build.

1. Phase 1–2 (migration, normalizer, service wiring, types, shared view).
2. Phase 3 (editor + builder wiring + i18n), verify in the browser.
3. Phase 4 (public renderer), verify as a visitor on desktop and phone width.
4. Phase 5 (docs, full build, quickstart pass).
