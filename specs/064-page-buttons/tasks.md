---

description: "Task list for Lesson Page Buttons"
---

# Tasks: Lesson Page Buttons

**Input**: Design documents from `/specs/064-page-buttons/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus a pure unit test for the button content normalizer, which runs locally. No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`). Builds on specs 062/063 (blocks already exist in `BE/lessons/` and `FE/components/admin/lessons/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher adds/customizes/reorders/removes buttons in the page builder (P1), US2 = visitors see the buttons on the lesson page (P1)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V41__lesson_page_button_blocks.sql` per [data-model.md](data-model.md): `ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;` then re-add it as `CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON'))`. Nothing else (no table, column or index); the V40 `lesson_page_blocks_image_ref_check` already keeps `image_id` NULL for buttons.

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create `BE/lessons/service/ButtonContent.java`: pure static helper (no Spring), constants `MAX_LABEL_LENGTH = 40`, `COLORS = [primary, blue, green, amber, red, slate]`, `SIZES = [SMALL, MEDIUM, LARGE]`, and `static JsonNode normalize(JsonNode content)` that returns a new `ObjectNode` with exactly `label`, `color`, `size`: label must be textual, control characters removed, `\n\r\t` → space, trimmed, 1–40 characters; `color`/`size` must be in the allowed sets; any violation throws `IllegalArgumentException` with a Spanish message (e.g. "La etiqueta del botón no puede estar vacía." / "…no puede superar los 40 caracteres." / "Color de botón no válido." / "Tamaño de botón no válido."); unknown extra keys dropped (research R4)
- [X] T003 [P] Create pure unit test `back-end/src/test/java/com/kuky/backend/lessons/ButtonContentTest.java` (no DB): valid content round-trips; label trimmed and control chars stripped; whitespace-only, missing, non-text and 41-character labels rejected while 40 is accepted; every palette id and size accepted; unknown color/size/lowercase size rejected; extra keys dropped; markup like `<b>x</b>` kept verbatim as text (depends on T002)
- [X] T004 Wire the type into `BE/lessons/service/PageBlockService.java`: add `static final String TYPE_BUTTON = "BUTTON";` and a `TYPE_BUTTON` branch in `normalizeContent` calling `ButtonContent.normalize(content)`; the existing `imageId != null` guards in `create`/`update` already reject an image on a non-IMAGE block (verify, do not duplicate); `PageBlock.viewContent()` and `LessonPageService` need no change (research R5) (depends on T002)
- [X] T005 [P] Extend `FE/lib/pageBlocks.ts`: add `ButtonColor`, `ButtonSize`, `ButtonBlockContent`, `ButtonBlock` and `AdminButtonBlock` per [data-model.md](data-model.md); extend `PageBlock` and `AdminPageBlock` unions; export `BUTTON_LABEL_MAX_LENGTH = 40`, `BUTTON_COLORS`, `BUTTON_SIZES` (ordered id arrays), `DEFAULT_BUTTON: ButtonBlockContent` (`{label: "Botón", color: "primary", size: "MEDIUM"}`); add `createButtonBlock(pageId, content = DEFAULT_BUTTON)` (POST `{type:"BUTTON", content}`) and `updateButtonBlock(id, content)` (PUT `{content}`) using the existing `apiCall`
- [X] T006 [P] Create `FE/components/lessons/ButtonBlockView.tsx` (named export, props `{content: ButtonBlockContent}`): wrapper `div.my-6.flex.justify-center` containing `<button type="button">` with **no** `onClick`, not `disabled`, solid filled; static lookup objects mapping each color id → full Tailwind class strings (background + foreground with ≥ 4.5:1 contrast: white text on `primary`/`blue`/`green`/`red`/`slate`, dark text on `amber`; include hover/focus-visible ring) and each size → height/padding/font classes (`h-8 px-3 text-sm` / `h-10 px-5 text-base` / `h-12 px-8 text-lg`); label rendered as a plain React text child with `max-w-full whitespace-normal break-words` so long labels wrap; unrecognized `color`/`size` falls back to the defaults (research R2, R3, R6, R7)

**Checkpoint**: the type is accepted end to end and the shared visual component exists.

---

## Phase 3: User Story 1 — Teacher adds a customized button to a lesson page (Priority: P1)

**Goal**: In the page builder the teacher can add a button block, edit its label/color/size with a live preview, reorder it among other blocks, and delete it; limits and validation hold; non-teachers are refused.

**Independent Test**: Quickstart §2 — add a button, change label/color/size, save, reload the builder (values persist), reorder, delete, hit the 30-block limit, enter an empty/41-character label.

### Tests for User Story 1

- [X] T007 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/ButtonBlockIntegrationTest.java` (copy the setup/cleanup/helpers of `PageBlockIntegrationTest`): create returns 201 with normalized `{label,color,size}` and appended position; update replaces all three fields; invalid label (empty, whitespace, 41 chars), color, size → 422 `VALIDATION_ERROR` and stored data unchanged; `imageId` on a BUTTON → 422; 31st block of mixed types → 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`; reorder with TEXT + BUTTON mixed keeps each block's content; delete compacts positions; student and signed-out callers get 403/401 on create/update/reorder/delete (FR-011)

### Implementation for User Story 1

- [X] T008 [P] [US1] Create `FE/components/admin/lessons/ButtonBlockEditor.tsx` modelled on `ImageBlockEditor.tsx` (props `initial: ButtonBlockContent`, `saving`, `error`, `onSave(value: ButtonBlockContent)`, `onCancel`, `onDirtyChange`): label `Input` (`maxLength` 40, character counter via `pageBlocks.characters`), color swatch radio group built from `BUTTON_COLORS` (each swatch `aria-label` = translated color name, selected state visible), size radio/segmented group from `BUTTON_SIZES`, a live preview using `ButtonBlockView` with the current draft, dirty tracking + cleanup effect identical to `ImageBlockEditor`, client-side check that the trimmed label is non-empty before calling `onSave` (server still authoritative)
- [X] T009 [US1] Wire buttons into `FE/components/admin/lessons/PageContentEditor.tsx`: import `createButtonBlock`, `updateButtonBlock`, `ButtonBlockEditor`, `ButtonBlockView`; add `addButton` (like `addImage`: `createButtonBlock(pageId)` → `load()` → `startEditing(block.id)`, errors through `errorMessage` into `actionError`); add an **Añadir botón** `Button` (variant outline, `disabled={busy || atLimit}`, lucide `MousePointerClick` icon) next to the image button; add `saveButton(value)` mirroring `saveImage` (calls `updateButtonBlock`); extend the block row rendering with a `BUTTON` branch (editing → `ButtonBlockEditor`, else `ButtonBlockView`) so the existing ternary still narrows `TextBlockEditor`/`RichTextDocument` to TEXT blocks only (depends on T005, T006, T008)
- [X] T010 [P] [US1] Add i18n strings under `pageBlocks` in `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`: `addButton`, `buttonLabelLabel`, `buttonLabelHelp`, `buttonColorLabel`, `buttonSizeLabel`, `buttonPreview`, `buttonLabelRequired`, color names (`color.primary`, `.blue`, `.green`, `.amber`, `.red`, `.slate`) and size names (`size.SMALL`, `.MEDIUM`, `.LARGE`); update the `empty` hint to mention buttons only if it currently lists block types; default label stays "Botón" in `DEFAULT_BUTTON` (T005) (keep the three locale files in the same key shape)
- [ ] T011 [US1] Verify in the running app (constitution workflow rule): start back-end (`local` profile) + `npm run dev`, then walk Quickstart §2 on `/panel/paginas/{pageId}` — add, live-preview each color and size, save/reload, empty and 41-character label errors, reorder among text/image blocks, delete with confirmation, limit at 30; check the browser console for errors and capture a screenshot (depends on T001, T004, T007, T009, T010)

**Checkpoint**: User Story 1 is fully functional and testable on its own (the teacher can build pages with buttons; the public page is verified next).

---

## Phase 4: User Story 2 — Visitors see the buttons on the lesson page (Priority: P1)

**Goal**: Any visitor sees each button at its position with the stored label, color and size; clicking does nothing; pages without buttons are unchanged.

**Independent Test**: Quickstart §3 — signed-out visitor, page with text + small blue button + large red button + text; click/keyboard activation does nothing; phone width with a 40-character label; page without buttons unchanged.

### Tests for User Story 2

- [X] T012 [P] [US2] Extend `ButtonBlockIntegrationTest.java` (same file as T007, add after it): public `GET /api/v1/lessons/{id}` as a signed-out caller returns the BUTTON block as `{id, type:"BUTTON", content:{label,color,size}}` in position among TEXT/IMAGE blocks; a page with no buttons returns the same shape as before; after the teacher updates the button the next public read shows the new values (US2-6)

### Implementation for User Story 2

- [X] T013 [US2] Add the `BUTTON` branch to `FE/components/lessons/BlockRenderer.tsx`: `if (block.type === "BUTTON") return <ButtonBlockView key={block.id} content={block.content} />;` (depends on T006)
- [ ] T014 [US2] Verify in the running app as a signed-out visitor on `/lecciones/{lessonId}?pagina=N` (Quickstart §3): order/color/size correct and sizes visibly distinct, click and Enter/Space do nothing (no navigation, no console error), phone-sized viewport (`resize_window` mobile) with a 40-character label wraps without horizontal scroll, a page without buttons is unchanged; reset the viewport to desktop afterwards (depends on T013, T011)

**Checkpoint**: Both user stories work independently and together.

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T015 [P] Update `CLAUDE.md`: add a **Page buttons** bullet after **Lesson page images** in "Key implementation notes → Back-end" (BUTTON block type in `lesson_page_blocks`, V41, content `{label,color,size}`, `ButtonContent.normalize` whitelist, palette ids and sizes mirrored front-end/back-end, inert `<button type="button">`, see `specs/064-page-buttons/`), and mention buttons in the `/lecciones/{id}` and `/panel` rows of the "Current pages" table and in the page-builder sentence ("text and images" → "text, images and buttons")
- [X] T016 [P] Keep the palette in sync: add a comment in `ButtonContent.java` and in `FE/lib/pageBlocks.ts` pointing at each other (same pattern as `isSafeHref`), listing the six color ids and three size ids
- [X] T017 Run `npm run lint && npm run format && npm run build` in `front-end/` and `./gradlew build` in `back-end/` (integration tests skip locally; `ButtonContentTest` must pass); fix any findings
- [ ] T018 Run the full [quickstart.md](quickstart.md) once more end to end and confirm every scenario's expected outcome

---

## Dependencies & Execution Order

### Phase dependencies

- Setup (T001) → Foundational (T002–T006) → US1 (T007–T011) → US2 (T012–T014) → Polish (T015–T018).
- US2's implementation (T013) only needs the foundational `ButtonBlockView` (T006), so it can be coded in parallel with US1; its browser check (T014) needs a button created through US1 (or via API).

### Task-level dependencies

- T003 → T002; T004 → T002; T009 → T005, T006, T008; T011 → T001, T004, T007, T009, T010; T013 → T006; T014 → T013, T011.
- Adding `ButtonBlock` to the `PageBlock`/`AdminPageBlock` unions (T005) makes `PageContentEditor.tsx` fail type-checking until T009 narrows the TEXT branch, so land T005 and T009 together (or temporarily keep the front-end build for T009).

### Parallel opportunities

- After T001: T002, T005, T006 in parallel (different files); then T003 and T004 (both need T002) in parallel.
- In US1: T007 (test), T008 (editor), T010 (i18n) in parallel; T009 after T008.
- T012 can be written while T008–T010 are in progress. T015 and T016 in parallel.

## Implementation Strategy

**MVP = User Story 1 plus T013** (the single `BlockRenderer` line): once the teacher can create buttons and the public renderer shows them, the feature is demonstrable. Then T012/T014 lock down the public behavior and Polish closes out documentation and the build.

1. Phase 1–2 (migration, normalizer, service wiring, types, shared view).
2. Phase 3 (editor + builder wiring + i18n), verify in the browser.
3. Phase 4 (public renderer), verify as a visitor on desktop and phone width.
4. Phase 5 (docs, sync comments, full build, quickstart pass).
