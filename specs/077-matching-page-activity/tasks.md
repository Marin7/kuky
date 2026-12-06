---

description: "Task list for the Matching Activity Block"
---

# Tasks: Matching Activity Block

**Input**: Design documents from `/specs/077-matching-page-activity/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end unit tests are included because sibling blocks have them (plan Testing section); the integration test runs in CI only (CLAUDE.md). No front-end test suite exists, so the front-end is verified manually per `quickstart.md`.

**Organization**: Grouped by user story. Paths are relative to the repo root. `J` = `back-end/src/main/java/com/kuky/backend/lessons`, `T` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`. Model every task on the sibling linked activity of spec 075 (`LinkedDragDrop*`) and spec 076 (`MultiBlank*`, reveal from `FillAnswer*`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 (teacher authoring), US2 (visitor), US3 (builder preview)

---

## Phase 1: Setup

- [x] T001 Add `back-end/src/main/resources/db/migration/V56__matching_blocks.sql`: drop and re-add `lesson_page_blocks_type_check` (types `TEXT, IMAGE, BUTTON, TEXT_INPUT, GROUP, ACTIVITY, FILL_ANSWER, DRAG_DROP_LINKED, MULTI_BLANK, MATCHING`) and `lesson_page_blocks_group_no_nesting_check` (add `MATCHING` to the non-nestable list), copying `V55__multi_blank_blocks.sql` (no data change)

---

## Phase 2: Foundational (blocks all user stories)

**Purpose**: the pure content model, link rules and constants every story uses.

- [x] T002 Create `J/service/MatchingContent.java` (pure, no Spring, like `LinkedDragDropContent`): constants `MAX_PROMPT_LENGTH=300`, `MAX_EXPLANATION_LENGTH=300`, `MIN_LEFT=2`, `MAX_ITEMS=10`; `normalize(JsonNode)` rebuilding exactly `{prompt, explanation, leftIds, rightIds, pairs:[{leftId,rightId}]}` per [data-model.md](data-model.md) (distinct UUIDs, left/right disjoint, each pair's ids ∈ their lists, one pair per left and per right; over 10 per side → `ActivityFullException`, else `IllegalArgumentException` with Spanish messages); `without(stored, removed)`; accessors `leftIds`, `rightIds`, `pairedRight(stored,leftId)`, `explanation`; `existingLeft/existingRight(stored, pageBlocks)` (ids still present with type BUTTON/TEXT/IMAGE); `isPlayable(stored, pageBlocks)` (≥ 2 existing left, each with a pair to an existing right); `check(stored, pageBlocks, List<String> pairs)` → per-left `boolean[]` (null/unknown/duplicated right ⇒ false, matching by block id); `revealPairs(stored, pageBlocks)` (right id per existing left, in order); `publicView(stored, pageBlocks)` → `{prompt,leftIds,rightIds}` of existing items
- [x] T003 [P] Create `T/MatchingContentTest.java` (pure JUnit): normalize keeps the whitelist shape, drops extra fields; rejects non-UUID ids, repeated id, id on both sides, pair with unknown left/right, right used twice, prompt/explanation > 300; 11 per side → `ActivityFullException`; empty draft valid; `without` drops items and their pairs; `isPlayable` cases (1 left, unpaired left, deleted right); `check` right, wrong, duplicate use, unpaired, unknown id; `publicView` has no pairs/explanation
- [x] T004 [P] Add the front-end mirror in `FE/lib/pageBlocks.ts`: `MATCHING_PROMPT_MAX_LENGTH=300`, `MATCHING_EXPLANATION_MAX_LENGTH=300`, `MATCHING_MIN_LEFT=2`, `MATCHING_MAX_ITEMS=10`; types `MatchingPublicContent {prompt, leftIds?, rightIds?}`, `MatchingContent` (admin shape with `explanation`, `pairs`), `MatchingBlock`, `AdminMatchingBlock` added to the block unions; extend `LinkRole` with `"LEFT" | "RIGHT"`; `DEFAULT_MATCHING` (empty draft); `matchingMissing(content, existingBlocks)` listing what an incomplete activity lacks
- [x] T005 Extend `J/service/BlockLinks.java`: roles `LEFT`, `RIGHT`; `linkMap` branch for `MATCHING` using `MatchingContent.existingLeft/existingRight`
- [x] T006 Extend `J/service/PageBlockService.java`: `TYPE_MATCHING` constant; `normalizeContent` → `MatchingContent.normalize`; `create` refuses `parentId != null` for MATCHING (422, "…solo puede estar en la página, no dentro de un grupo.") and calls `requireLinks`; `update` runs `requireLinks` for MATCHING; generalise `requireLinks` so MATCHING ids must be BUTTON/TEXT/IMAGE blocks of this page ("Un elemento debe ser un botón, un texto o una imagen de esta página.") and the "already part of another activity" scan includes MATCHING's `leftIds ∪ rightIds` (both as `mine` and as `theirs`); `unlink` applies `MatchingContent.without` to MATCHING blocks
- [x] T007 [P] Edit `J/service/PageLayout.java` (MATCHING cannot be a group child) and `J/model/PageBlock.java` (`publicContent()` keeps only `{prompt}` for MATCHING)
- [x] T008 [P] Extend `T/PageLayoutTest.java`, `T/PageBlockPublicContentTest.java` and `T/TheoryBlocksTest.java` with MATCHING cases (rejected in group, public content `{prompt}` only, not allowed on theory pages)
- [x] T009 [P] Edit `FE/lib/pageLayout.ts` callers so the activity cannot go into a group: add the MATCHING block ids to `Arrangement.noGroup` wherever the other activities are added (`components/admin/lessons/PageContentEditor.tsx`, search `noGroup`)

**Checkpoint**: content model, link rules and constants ready; `./gradlew test --tests '*MatchingContentTest'` passes.

---

## Phase 3: User Story 1 — Teacher builds a matching activity (Priority: P1)

**Goal**: the teacher adds the block, links existing buttons/text/image blocks to both sides, sets the pairs, saves, reloads, moves and deletes it.

**Independent Test**: [quickstart.md](quickstart.md) §1.

- [x] T010 [US1] Extend `PageBlockService.adminOf` (not a DTO: single-block responses only loaded links for BUTTON and TEXT_INPUT) so linked BUTTON/TEXT/IMAGE blocks carry `activityId` + `activityRole` `LEFT`/`RIGHT` (follow how DRAG_DROP_LINKED roles reach `PageBlockAdminResponse`, via `BlockLinks.linkMap`) and MATCHING admin content returns the full stored content
- [x] T011 [P] [US1] Add `FE/lib/pageBlocks.ts` API helpers `createMatchingBlock(pageId, content = DEFAULT_MATCHING)` and `updateMatchingBlock(id, content)` (same shape as `createMultiBlankBlock`/`updateMultiBlankBlock`)
- [x] T012 [P] [US1] Generalise `FE/components/admin/lessons/LinkedBlocksPicker.tsx` so labels fall back per block type (button label, text excerpt, image alt or "Imagen N") — accept an optional `noLabelText` prop instead of the hard-coded drag-and-drop key
- [x] T013 [US1] Create `FE/components/admin/lessons/MatchingEditor.tsx`: instruction + explanation fields, two `LinkedBlocksPicker`s (left/right, `max=MATCHING_MAX_ITEMS`, options = BUTTON/TEXT/IMAGE blocks of the page not linked elsewhere and not on the other side), and per-left-item `Select` for its correct right item (a right item already chosen is disabled); Save/Cancel like `LinkedDragDropEditor`
- [x] T014 [P] [US1] Create `FE/components/admin/lessons/MatchingBlockCard.tsx`: lists left → right labels and what is missing (via `matchingMissing`), Edit/Delete like `LinkedDragDropBlockCard`
- [x] T015 [US1] Edit `FE/components/admin/lessons/PageContentEditor.tsx`: **Añadir actividad de emparejar** button (top level only, hidden on theory lessons, like the other activity buttons), `saveMatching` handling `ACTIVITY_FULL`, `renderMatching`, badges **Elemento izquierdo de una actividad** / **Elemento derecho de una actividad** on linked blocks, include MATCHING in the block-type switches (labels, move/delete handling, arrangement `noGroup`)
- [x] T016 [P] [US1] Add i18n keys (`pageBlocks.addMatching`, `matchingLabel`, prompt/explanation labels, left/right titles, pair picker, badges, missing-text, full/error messages) to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: teacher can author, reload and delete a matching activity; `npm run lint && npm run build` pass.

---

## Phase 4: User Story 2 — Visitor matches, checks and reveals (Priority: P1)

**Goal**: public lesson shows the linked blocks as selectable items; pair, check, retry, reveal after 3 wrong checks, nothing stored.

**Independent Test**: [quickstart.md](quickstart.md) §2.

- [x] T017 [US2] Extend `J/dto/CheckAnswerRequest.java` with `List<String> pairs`, `J/dto/RevealAnswerResponse.java` with `List<String> pairs` (keep `@JsonInclude(NON_NULL)`; `answer` stays a nullable String), and update `J/controller/LessonBlockCheckController.java` to pass `pairs` through
- [x] T018 [US2] In `J/service/PageBlockService.java` add `checkMatching` (404 when not playable, 422 when `pairs` null or length ≠ existing left count, result via `MatchingContent.check`, explanation only when all right, response reuses `results`) wired into `check(...)`; extend `reveal(...)` with a MATCHING branch returning `pairs` + explanation (404 when not playable)
- [x] T019 [US2] Edit `J/service/LessonPageService.java` `getLessonView`: for each MATCHING on the same page — playable → tag its existing left/right blocks (`activityOfButton`, `roleOf` `LEFT`/`RIGHT`) and put `MatchingContent.publicView` into `linkedPublic`; not playable → `hiddenActivities`
- [x] T020 [P] [US2] Create `T/MatchingBlockIntegrationTest.java` (CI Postgres only, modelled on `MultiBlankBlockIntegrationTest`): create/update/links refusals (non-linkable type, linked elsewhere, both sides), public lesson JSON has no pairs/explanation, check right/wrong/422/404, reveal, delete linked block cleans pairs, group/theory refusals
- [x] T021 [P] [US2] Add `FE/lib/pageBlocks.ts` visitor helpers: `checkMatching(blockId, pairs)`, `revealMatching(blockId)`, `matchingChecker(blockId, content)` (server for public content, local compare when the content carries `pairs`) and `matchingReveal(blockId, content)` returning the same shapes
- [x] T022 [US2] Create `FE/components/lessons/MatchingContext.tsx`: page-level `MatchingProvider` / `useMatching(activityId)` keeping per activity `selected` (side + block id), `pairs` (leftId → rightId, a right used once), `status` (`idle | correct | wrong | revealed`), per-pair marks, `wrongTries`; actions `select(blockId, role)`, `unpair(blockId)`, `check()`, `reveal()`, `clearSelection()`; locked when correct/revealed; `useHasMatchingProvider()`
- [x] T023 [US2] Create `FE/components/lessons/MatchingItem.tsx`: wrapper rendering any BUTTON/TEXT/IMAGE block as `role="button"`, `tabIndex=0`, `aria-pressed`, accessible name (button label / text content / image alt or "Imagen N") + pairing state; shows selection ring, pair number badge and colour, right/wrong ring after a check; Enter/Space selects, Escape clears; links inside a linked text item do not navigate while playable
- [x] T024 [US2] Create `FE/components/lessons/MatchingBlockView.tsx`: instruction, **Comprobar** (disabled until every left item is paired and while locked), feedback (right/wrong count), explanation when correct/revealed, **Mostrar respuesta** after 3 wrong checks; registers its `check`/`reveal` in the context from `matchingChecker`/`matchingReveal`
- [x] T025 [US2] Edit `FE/components/lessons/BlockRenderer.tsx`: wrap the page in `MatchingProvider`; in `BlockView` render TEXT/IMAGE/BUTTON blocks with `activityRole` `LEFT`/`RIGHT` as `MatchingItem` (only when inside the provider; otherwise plain), and `block.type === "MATCHING"` as `MatchingBlockView`; keep an unlinked/unplayable block inert and unchanged
- [x] T026 [P] [US2] Add visitor i18n keys (select hint, paired/unpaired announcements, Comprobar, right/wrong feedback, Mostrar respuesta, "Imagen N") to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`

**Checkpoint**: full visitor flow works signed out; `GET /lessons/{id}` carries no pairs; integration test written (runs in CI).

---

## Phase 5: User Story 3 — Builder preview (Priority: P2)

**Goal**: the activity card has a try-it preview that behaves like the public block and lists what is missing.

**Independent Test**: [quickstart.md](quickstart.md) §3.

- [x] T027 [US3] Create `FE/components/admin/lessons/MatchingPreview.tsx`: own `MatchingProvider` whose `check`/`reveal` compare locally with the admin content, rendering the linked blocks (from the page's admin blocks) as `MatchingItem`s next to `MatchingBlockView`; **Reiniciar** button
- [x] T028 [US3] Edit `FE/components/admin/lessons/MatchingBlockCard.tsx` and `PageContentEditor.tsx` to show the preview when the activity is playable and the "what is missing" list otherwise (reuse `matchingMissing`)

**Checkpoint**: preview and card match the public behaviour.

---

## Phase 6: Polish & cross-cutting

- [x] T029 [P] Document the block in `CLAUDE.md` (new **Matching activity** bullet after **Multi-blank activity**; add the matching activity to the `/lecciones/{id}` and `/panel` rows)
- [x] T030 Run `./gradlew test` (back-end, `back-end/`) and `npm run lint && npm run build` (front-end, `front-end/`); fix findings
- [x] T031 Verify in a running browser per [quickstart.md](quickstart.md) §1–§3 (constitution workflow): authoring, pairing with mixed item types, wrong/right/reveal, keyboard-only use, mobile width, no pairs in the network payload, unchanged pages without the block, homework matching and other activities unaffected

---

## Dependencies & execution order

- T001 → T002…T009 (Foundational) → US1 (T010–T016) and US2 (T017–T026) → US3 (T027–T028) → Polish.
- US1 and US2 back-end parts share `PageBlockService`/`LessonPageService` (T006, T018, T019): do them in task order, not in parallel. US2's front-end (T021–T026) needs T004 and, to be testable end-to-end, the US1 authoring path (T010–T015).
- US3 depends on US2's `MatchingContext`/`MatchingItem`/`MatchingBlockView`.

## Parallel opportunities

- After T002: T003, T004, T007, T008, T009 in parallel (different files).
- US1: T011, T012, T014, T016 in parallel; T013 and T015 follow.
- US2: T020, T021, T026 in parallel with each other; T022 → T023 → T024 → T025 in order.

## Implementation strategy

- **MVP = US1 + US2** (P1): without both there is nothing to author or play. Ship after T001–T026 and T030–T031.
- **Then US3** (P2) preview and polish.
- Commit per phase checkpoint; the integration test (T020) is validated by CI, not locally.
