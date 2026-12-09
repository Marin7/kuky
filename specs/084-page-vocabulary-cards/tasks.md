# Tasks: Page Vocabulary Cards (replaces whole-text translations)

**Input**: Design documents from `specs/084-page-vocabulary-cards/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [quickstart.md](./quickstart.md)

**Tests**: The plan calls for a pure unit test and an integration test, following house practice for every lessons feature. They are included. Integration tests run in CI only (`./gradlew test` skips them locally).

**Browser verification (constitution)**: every story ends with a browser-check task. A story's UI tasks are not marked complete until that check passes.

**Commit rule (constitution, "no dead code")**: US1, US2 and US3 are committed **together**. Intermediate milestones are for trying things locally, not for committing.

**Paths**: `BE` = `back-end/src/main/java/com/kuky/backend/lessons`, `BT` = `back-end/src/test/java/com/kuky/backend/lessons`, `FE` = `front-end/src`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: US1 learner cards, US2 builder vocabulary, US3 removal of spec 082 from the UI

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V62__page_vocabulary.sql`, exactly as in data-model.md, with a header comment citing spec 084 and the permanent discard of spec-082 data. It must:
  - drop `lesson_pages.translations` and `published_translations`
  - add `vocabulary JSONB NOT NULL DEFAULT '[]'` and `published_vocabulary JSONB NOT NULL DEFAULT '[]'`
  - drop `translations` from `lesson_page_blocks` and from `lesson_page_published_blocks`

---

## Phase 2: Foundational (blocks every story)

**Purpose**: Once V62 drops the columns, the back end must stop referencing them, and the vocabulary storage, API and shared front-end types must exist. They feed the learner view (US1) and the builder (US2).

### Remove spec 082 from the back end

- [X] T002 Delete `BE/service/Translations.java` and the tests `BT/TranslationsTest.java`, `BT/PageBlockPublicTranslationsTest.java` and `BT/LessonTextTranslationsIntegrationTest.java`.
- [X] T003 [P] In `BE/model/PageBlock.java`, remove the `translations` component and `publicTranslations()`. Keep `publicContent()` as the only content accessor on public paths. Fix every constructor call site found by the compiler.
- [X] T004 [P] In `BE/repository/PageBlockRepository.java`, remove `translations` from `BLOCK_COLUMNS` and from the row mapper, and delete `setTranslations`.
- [X] T005 [P] Remove `translations` / `explanationTranslations` from these DTOs, keeping their other fields and Jackson annotations unchanged:
  - `BE/dto/PageBlockResponse.java`
  - `BE/dto/PageBlockAdminResponse.java`
  - `BE/dto/CheckAnswerResponse.java`
  - `BE/dto/RevealAnswerResponse.java`
  - `BE/dto/LessonPageRequest.java`
- [X] T006 In `BE/service/PageBlockService.java`, remove the reading and normalizing of `content.translations` on create/update and the `setTranslations` calls. A request that still carries `content.translations` must be accepted, with the key ignored and never stored, which the content normalizers' whitelists already do. Remove the explanation translations from the `check` / `reveal` responses.
- [X] T007 In `BE/service/PublicPageAssembler.java`, stop passing block translations into `PageBlockResponse`.

### Vocabulary storage and API

- [X] T008 [P] Create the pure normalizer `BE/service/Vocabulary.java` with `MAX_WORDS = 20`, `MAX_TEXT = 60`, `key(String es)` and `JsonNode normalize(JsonNode words)`, following research R3/R4:
  - clean each text (trim, collapse inner whitespace, remove control characters)
  - check the length limits and require at least one of `ro`/`en`
  - refuse duplicate `es` by `key()` (lower-case, `Locale.ROOT`, accents kept)
  - keep a valid, unique UUID `id`, otherwise assign a new one; store empty translations as `""`
  - return the canonical array `[{id, es, ro, en}]`
  - on any rule failure, throw `IllegalArgumentException` with a Spanish message naming the position or word ("Máximo 20 palabras por página", "Palabra N: …", "«x» ya está en la lista")
- [X] T009 [P] Write `BT/VocabularyTest.java`, which unit-tests T008: an empty list, trimming and inner-whitespace collapse, 60/61 characters, missing `es`, neither translation, a whitespace-only translation counting as absent, a case-insensitive duplicate with accents still distinct (*papá* ≠ *papa*), 20/21 words, id kept, id assigned for missing/invalid/repeated ids, and order preserved.
- [X] T010 [P] Create `BE/dto/VocabularyWordDto.java` (record `id, es, ro, en`) and `BE/dto/UpdateVocabularyRequest.java` (record with `@NotNull List<VocabularyWordDto> words`).
- [X] T011 In `BE/model/LessonPage.java`, replace the `translations` / `publishedTranslations` components with `vocabulary` / `publishedVocabulary` (`JsonNode`, never null, `[]` when empty).
- [X] T012 Update `BE/repository/LessonPageRepository.java`:
  - read `vocabulary` / `published_vocabulary` in the row mapper in place of the translations
  - `updateText` no longer writes translations
  - `publishText` sets `published_vocabulary = vocabulary`, and `restoreText` sets `vocabulary = published_vocabulary`
  - add `updateVocabulary(UUID id, JsonNode words)`, which writes `CAST(:v AS jsonb)` and `updated_at = now()`
- [X] T013 Swap the `translations` field for `List<VocabularyWordDto> vocabulary` in `BE/dto/LessonPageResponse.java` (published list), `BE/dto/LessonPagePreviewResponse.java` (draft list) and `BE/dto/LessonPageAdminResponse.java` (draft list), and update their javadoc.
- [X] T014 Update `BE/service/LessonPageService.java`:
  - remove the use of `Translations`, and stop sending translations in `update`
  - fill `vocabulary` in `getLessonView` (published), `preview` (draft) and the admin mapper (draft)
  - add `LessonPageAdminResponse updateVocabulary(UUID id, UpdateVocabularyRequest req)`. It finds the page (404 `LESSON_PAGE_NOT_FOUND`), takes `lockPage`, normalizes with `Vocabulary.normalize`, and only if the result differs from the stored draft (JSON equality, R5, FR-006) calls `updateVocabulary` and then `markDraftChanged`. It returns the admin response.
- [X] T015 In `BE/controller/LessonPageAdminController.java`, add `@PutMapping("/lesson-pages/{id}/vocabulary")` taking `@Valid @RequestBody UpdateVocabularyRequest`, which delegates to `updateVocabulary`. It is ADMIN-only through the existing `/api/v1/admin/**` rule.
- [X] T016 Write `BT/PageVocabularyIntegrationTest.java` (modelled on the existing lesson-page integration tests). It covers:
  - PUT saves, assigns ids and returns the draft list; status becomes `CHANGED` on a published page, and an unchanged re-PUT leaves it `PUBLISHED`
  - the public `GET /api/v1/lessons/{id}` shows the published list only
  - publish copies the list, and discard restores it
  - preview shows the draft
  - 422 for 21 words, a duplicate, no translation and 61 characters
  - 400 when `words` is missing
  - 403 for a non-admin, and 404 for an unknown page
  - check/reveal responses carry no `explanationTranslations`, and a block update still sending `content.translations` succeeds without storing them
- [X] T017 Run `cd back-end; ./gradlew build` and fix any remaining compile errors or test references to the removed translations.

### Shared front-end types and API

- [X] T018 [P] Create `FE/lib/vocabulary.ts` with:
  - `VocabularyWord` (`{id, es, ro, en}`) and `VocabularyLanguage = "ro" | "en"`
  - `VOCABULARY_MAX_WORDS = 20` and `VOCABULARY_TEXT_MAX = 60` (comment: mirror `Vocabulary.java`, keep identical)
  - `cleanVocabularyText` (trim, collapse inner whitespace, strip control characters), `vocabularyKey` (lower-case, accents kept) and `validateVocabularyWord(word, others)`, which returns a Spanish error key or null
  - `updatePageVocabulary(pageId, words)`, which calls `PUT /api/v1/admin/lesson-pages/{id}/vocabulary` with `credentials: 'include'` the same way `lib/lessonPages.ts` does, and returns `AdminLessonPage`
- [X] T019 [P] In `FE/lib/lessonPages.ts`, **add** `vocabulary: VocabularyWord[]` to `LessonPage`, `AdminLessonPage` and `LessonPagePreview`. The spec-082 `translations` fields stay until US3 (T035), so the front end keeps type-checking between phases.

**Checkpoint**: the API serves `vocabulary` everywhere, spec 082 is gone from the back end, the back-end build is green, and the front-end types and API call exist.

---

## Phase 3: User Story 1 — Learner reveals the translation of a word (Priority: P1) 🎯 MVP

**Goal**: published pages show a collapsed "Vocabulario (N)" toggle under their content. Each word shows its Spanish text and Romanian/US flag cards that flip to reveal the translation.

**Independent Test**: put three words on a published page through `PUT …/vocabulary` and Publicar (or curl). On `/lecciones/{id}`, signed out, open the toggle, flip each card and check the translation, then change page and come back to see everything reset (quickstart 6–8).

- [X] T020 [P] [US1] In `FE/components/lessons/LanguageFlag.tsx`, make `en` render a simplified United States flag (13 stripes, blue canton, small star dots, legible at about 48×32) in place of the United Kingdom. Keep Romania and keep `aria-hidden`. Accept `VocabularyLanguage`; the `es` flag stays only until US3 removes it (T044). Update the doc comment to spec 084.
- [X] T021 [US1] Create `FE/components/lessons/VocabularyFlagCard.tsx`, a `<button type="button" aria-pressed>` with local `useState` turned state:
  - it uses the same CSS 3D flip classes as `FlipCardBlockView.tsx` (`perspective-[…]`, `transform-3d`, `rotate-y-180`, `backface-hidden`, `motion-reduce:transition-none`)
  - the front shows `LanguageFlag` large; the back shows the translation in `<span lang={lang}>` with `break-words`
  - `aria-label` uses `t("lessonView.vocabulary.cardLabel.ro|en", { word })`, and a polite live region announces the revealed text
  - focus ring as on other lesson buttons
  - it must not use `useReportActivityDone`
- [X] T022 [US1] Create `FE/components/lessons/VocabularyWordRow.tsx`. It shows the Spanish word (`lang="es"`, medium weight), then a `VocabularyFlagCard` for `ro` if non-empty and then for `en` if non-empty, always in that order. It is a flex row that wraps on narrow screens (word on its own line, cards below).
- [X] T023 [US1] Create `FE/components/lessons/VocabularySection.tsx`, which takes `words: VocabularyWord[]` and returns `null` when empty:
  - a Shadcn `Collapsible`, closed by default
  - its trigger is a full-width button "Vocabulario (N)" (`t("lessonView.vocabulary.toggle", { count })`) with a chevron and `aria-expanded`
  - the content is a list (`<ul>`) of `VocabularyWordRow` in array order, separated from the blocks by a top border and spacing
- [X] T024 [P] [US1] Add the i18n keys `lessonView.vocabulary.{toggle, cardLabel.ro, cardLabel.en}` to `FE/i18n/locales/es.ts`, `ro.ts` and `en.ts`. In Spanish they read "Vocabulario ({{count}})" and "Traducción al rumano de «{{word}}»" / "Traducción al inglés de «{{word}}»".
- [X] T025 [US1] In `FE/routes/lecciones.$lessonId.tsx`, render `<VocabularySection words={page.vocabulary ?? []} />` after `<BlockRenderer …/>`, inside the existing `PageCompletionProvider key={page.id}` subtree. Do it for both the regular page card and the theory-lesson layout, before the page navigation / `ContinueBar`, so it resets per page visit.
- [X] T026 [US1] In `FE/routes/panel_.vista-previa.$pageId.tsx`, render `<VocabularySection words={preview.vocabulary ?? []} />` after the preview's `BlockRenderer`.
- [X] T027 [US1] Verify US1 in the browser (preview tools, local back end + `npm run dev`). Run quickstart scenarios 6–8, plus 375 px width and reduced motion, and check the console has no errors. Do not mark T020–T026 complete before this passes.

**Checkpoint**: learners see and use vocabulary cards on published pages and in Vista previa (try locally; do not commit until US3 is done).

---

## Phase 4: User Story 2 — Teacher manages a page's vocabulary in the builder (Priority: P1)

**Goal**: a **Vocabulario** section at the bottom of `/panel/paginas/{pageId}` with inline rows (es/ro/en), each saved on its own, with up/down and delete, wired into the leave-page guard and Publicar blocking.

**Independent Test**: add, edit, reorder and delete words in the builder, reload, check the status badge and Vista previa, publish, and check the public page (quickstart 2–5).

- [X] T028 [P] [US2] Create `FE/components/admin/lessons/VocabularyRowEditor.tsx`:
  - props: `word` (saved word, or a new unsaved one), `isNew`, `others` (the other saved words, for the duplicate check), `canMoveUp`, `canMoveDown`, `onSave(word)`, `onCancel()`, `onMoveUp()`, `onMoveDown()`, `onDelete()`, `onDirtyChange(id, dirty)`, `saving`, `error`
  - three labelled Shadcn `Input`s (Español / Rumano / Inglés) with `maxLength={VOCABULARY_TEXT_MAX}` and counters
  - inline validation from `validateVocabularyWord`
  - **Guardar** is enabled only when dirty and valid; **Cancelar** reverts the row, or removes it when new
  - up/down are hidden or disabled for new rows; delete uses an `AlertDialog` confirmation
  - a server error message is shown under the row
- [X] T029 [US2] Create `FE/components/admin/lessons/VocabularyEditor.tsx`:
  - props: `pageId`, `words` (saved draft list), `onSaved(page: AdminLessonPage)`, `onDirtyChange(dirty)`
  - it keeps the saved list from the props plus local new rows (temporary client ids) and a dirty set
  - each save, delete or move builds the next full list from the **saved** list (R2) and calls `updatePageVocabulary`, then passes the response to `onSaved` and clears that row's dirty or new state; on failure it shows the 422 `message` on the row
  - **Añadir palabra** appends an empty new row and is disabled at `VOCABULARY_MAX_WORDS` saved+new, with a hint naming the limit
  - it reports `onDirtyChange(dirtySet.size > 0 || any new row)`
  - it shows a heading "Vocabulario", a short explanation and an empty-state line
- [X] T030 [P] [US2] Add the i18n keys `pageVocabulary.{title, help, empty, add, limit, es, ro, en, save, saving, cancel, moveUp, moveDown, delete, deleteTitle, deleteBody, errors.esRequired, errors.translationRequired, errors.tooLong, errors.duplicate, errors.saveFailed}` to `FE/i18n/locales/es.ts`, `ro.ts` and `en.ts`. Use Spanish wording in `es.ts`, and keep the other locales typed by `es.ts` with translated or copied values, as the existing admin keys do.
- [X] T031 [US2] In `FE/routes/panel_.paginas.$pageId.tsx`:
  - add `vocabularyDirty` state with a stable `handleVocabularyDirty` callback, and OR it into `dirty` so the existing `useBlocker` / `beforeunload` and `PublishBar blocked` cover it
  - reset it with the other dirty flags after publish/discard reloads
  - render `<VocabularyEditor pageId words={page.vocabulary} onSaved={…} onDirtyChange={handleVocabularyDirty} />` below `PageContentEditor`
  - `onSaved` replaces the route's admin page state, which refreshes the status badge in `PublishBar`
- [X] T032 [US2] Verify US2 in the browser with quickstart scenarios 2–5: add, validate, inline edit, leave-page guard, Publicar blocked while a row is dirty, status badge, Vista previa, publish/discard, and an unchanged save leaving the page **Publicada**. Do not mark T028–T031 complete before this passes.

**Checkpoint**: the teacher can author vocabulary end to end (try locally; do not commit until US3 is done).

---

## Phase 5: User Story 3 — The old whole-text translations are gone (Priority: P2)

**Goal**: no language drop-down, no **Traducciones** sections and no translation badges anywhere; every lesson text is Spanish.

**Independent Test**: quickstart scenario 1, plus `grep -rn "translations" front-end/src` finding no spec-082 references.

**Order**: clean up every file that imports the spec-082 modules first (T033–T043), and delete the modules last (T044), so the front end keeps building throughout.

- [X] T033 [US3] In `FE/routes/lecciones.$lessonId.tsx`, remove `LessonLanguageProvider`, `LanguageSwitch`, `pageLanguages` / `offered` and the `TranslatedText` / `TranslatedRichText` uses for the page title and description, rendering plain Spanish `page.title` / `page.description`. Keep the mute toggle, the close X and the `VocabularySection` from T025.
- [X] T034 [US3] In `FE/routes/panel_.vista-previa.$pageId.tsx`, remove the language provider, the switch and the translated title/description rendering. Keep the `VocabularySection` from T026.
- [X] T035 [P] [US3] In `FE/lib/lessonPages.ts`, remove `translations` from `LessonPage`, `AdminLessonPage`, `LessonPagePreview` and `LessonPageInput`, along with the `@/lib/translations` import. In `FE/lib/pageBlocks.ts`, remove the `translations` fields and the `@/lib/translations` imports and types.
- [X] T036 [P] [US3] In `FE/components/lessons/RichTextDocument.tsx`, `FlipCardBlockView.tsx` and `BlockRenderer.tsx`, remove the translation props and `Translated*` wrappers, rendering the Spanish content directly.
- [X] T037 [P] [US3] In `FE/components/lessons/ActivityBlockView.tsx`, `ActivityContext.tsx`, `FillAnswerBlockView.tsx` and `FillAnswerContext.tsx`, remove the prompt/explanation translation rendering and `explanationTranslations` handling. The explanation is Spanish only.
- [X] T038 [P] [US3] Do the same in `FE/components/lessons/MultiBlankBlockView.tsx`, `MultiBlankContext.tsx`, `MatchingBlockView.tsx`, `MatchingContext.tsx`, `MatchingItem.tsx`, `LinkedDragDropBlockView.tsx` and `LinkedDragDropContext.tsx`.
- [X] T039 [P] [US3] In `FE/components/admin/lessons/PageDetailsForm.tsx`, remove the `TranslationFields` and the translation state and warnings, and stop sending `translations` in `updateLessonPage`.
- [X] T040 [P] [US3] In `FE/components/admin/lessons/TextBlockEditor.tsx` and `FlipCardBlockEditor.tsx`, remove the `initialTranslations` props, `TranslationFields` and `translationsToSave`. Keep using `RichTextField`, and update its doc comment in `FE/components/admin/lessons/RichTextField.tsx` so it no longer mentions translations.
- [X] T041 [P] [US3] In `FE/components/admin/lessons/ActivityDetailsEditor.tsx`, `FillAnswerEditor.tsx`, `MultiBlankEditor.tsx`, `MatchingEditor.tsx` and `LinkedDragDropEditor.tsx`, remove the translation sections and props, and save plain content.
- [X] T042 [US3] In `FE/components/admin/lessons/PageContentEditor.tsx`, remove `TranslationBadge`, the `Translations` / `WithTranslations` types, the `initialTranslations` props and the merging of `translations` into saved content in `save`, `saveFlipCard`, `saveActivity`, `saveLinkedDragDrop`, `saveMatching`, `saveMultiBlank` and `saveFillAnswer`.
- [X] T043 [P] [US3] Remove the spec-082 i18n keys `lessonView.textLanguage`, `lessonView.textLanguageMenu` and the whole `pageBlocks.translations` block, plus any other 082-only keys, from `FE/i18n/locales/es.ts`, `ro.ts` and `en.ts`.
- [X] T044 [US3] Once nothing imports them, delete these files and remove the `es` flag and the `@/lib/translations` import from `FE/components/lessons/LanguageFlag.tsx`, so it only takes `VocabularyLanguage`:
  - `FE/lib/translations.ts`
  - `FE/components/lessons/LanguageSwitch.tsx`
  - `FE/components/lessons/LessonLanguageContext.tsx`
  - `FE/components/lessons/TranslatedText.tsx`
  - `FE/components/admin/lessons/TranslationFields.tsx`
  - `FE/components/admin/lessons/TranslationBadge.tsx`
- [X] T045 [US3] Verify US3 in the browser with quickstart scenario 1: no drop-down, no Traducciones sections, no badges, and a Spanish-only explanation after a correct answer. Confirm `grep -rn "translations" front-end/src` finds no spec-082 references, then re-check one US1 card flip and one US2 save for regressions. Do not mark T033–T044 complete before this passes.

**Checkpoint**: only one translation mechanism remains, the vocabulary cards. US1, US2 and US3 can now be committed together.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T046 Run `cd front-end; npm run lint; npm run format; npm run build` and fix every error.
- [X] T047 [P] Update `CLAUDE.md`:
  - replace the **Lesson text translations** bullet in *Key implementation notes* with a **Page vocabulary** bullet (spec 084, V62, the column pair copied by `publishText` / `restoreText`, `PUT /admin/lesson-pages/{id}/vocabulary`, `Vocabulary.normalize` mirrored by `lib/vocabulary.ts`, collapsed `VocabularySection`, flag cards that never gate Continuar)
  - remove the spec-082 mentions in the Page draft/publish and Lesson page audio bullets (the switch "left of the mute toggle", `LanguageSwitch`)
  - update the `/lecciones/{id}` and `/panel` rows of *Current pages* (flag drop-down and Traducciones → Vocabulario)
- [X] T048 [P] Add a note at the top of `specs/082-lesson-text-translations/spec.md` saying it was superseded by spec 084.
- [X] T049 Final full pass of quickstart.md scenarios 1–11 in the browser after all stories, with a screenshot of the opened Vocabulario section as proof.

---

## Dependencies & Execution Order

- **Setup (T001)** → **Foundational (T002–T019)**. After V62 the back end does not compile until T002–T007 and T011–T014 are done, so finish Phase 2 before running anything.
- **US1 (T020–T027)** depends on Phase 2 only. The flag card (T021) depends on the flags (T020); the word row (T022) on the card; the section (T023) on the row; the lesson-page and preview routes (T025–T026) on the section; the browser check (T027) on all of them.
- **US2 (T028–T032)** depends on Phase 2 only, and is independent of US1. T029 depends on T028; T031 on T029; T032 on all of them.
- **US3 (T033–T045)** depends on Phase 2. It edits the same two routes as US1 (T025/T026), so do it after US1, or merge carefully. T044 (delete modules) comes after T033–T043, and T045 last.
- **Polish (T046–T049)** comes after all stories. Commit once, after T045 or T049, with US1 + US2 + US3 together.

### Story order

```text
Phase 1 → Phase 2 ─┬─> US1 (MVP) ──> US3 ─┐
                   └─> US2 ───────────────┴─> Polish → single commit
```

## Parallel Examples

- **Phase 2**: T003, T004 and T005 (different files), then T008, T009 and T010 alongside them; T018 and T019 alongside the back-end work.
- **US1**: T020 and T024 together; then T021 → T022 → T023 → T025/T026 → T027.
- **US2**: T028 in parallel with T030; then T029 → T031 → T032. US2 can run alongside US1.
- **US3**: T035–T041 and T043 touch disjoint files and can go in parallel after T033–T034; then T042 → T044 → T045.

## Implementation Strategy

1. **MVP (local)**: Phase 1 + Phase 2 + US1. Learners see vocabulary that can be seeded through the API, and the back end is already free of spec 082. Try it locally; do not commit yet.
2. **Authoring (local)**: US2. Paula manages the words in the builder.
3. **Cleanup**: US3. The spec-082 UI is removed. **Commit US1, US2 and US3 together.** Committing US1/US2 alone would leave spec-082 front-end code that nothing uses, which the constitution forbids ("Dead code MUST NOT be committed").
4. **Polish**: docs and the final full browser pass.

## Implementation notes (deviations from the plan)

- **082 removal by restore**: every spec 082 code file was restored to its pre-082 version (`git show a72002f^:<path>`) and the files 082 added were deleted (including `RichTextField.tsx`; `TextBlockEditor` is back to its inline Tiptap editor). The 082 i18n hunks were reverse-applied.
- **One record for words**: `model/VocabularyWord` (`{id, es, ro, en}`) is used for storage, requests and responses; there is no separate `VocabularyWordDto`.
- **API call location**: `updatePageVocabulary` lives in `lib/lessonPages.ts` with the other page calls, not in `lib/vocabulary.ts`; `wordLanguages` was dropped once the row kept a fixed column per language.
- **Card columns**: a word without one translation keeps an empty slot in that column, so the Romanian and US cards line up from word to word (found during the US1 browser check).
- **Integration tests**: `PageVocabularyIntegrationTest` compiles but was not run locally (the local `kuky_test` database is missing); it runs in CI.
