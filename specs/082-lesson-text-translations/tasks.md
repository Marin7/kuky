---

description: "Task list for spec 082 — Optional Translations of Lesson Page Texts"
---

# Tasks: Optional Translations of Lesson Page Texts

**Input**: Design documents from `/specs/082-lesson-text-translations/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Included, as for every earlier lesson-page feature:

- Pure unit tests: `TranslationsTest`, `PageBlockPublicTranslationsTest`.
- One integration test class: `LessonTextTranslationsIntegrationTest`. It runs in CI against Postgres; locally `./gradlew build` skips integration tests.

**Organization**: Grouped by user story. Storage, validation and the admin **write** path (columns, `Translations` normalizer, request fields) are needed by every story, so they live in the Foundational phase. That lets US1 (the learner view) be tested with translations saved through the API before the builder UI (US2) exists.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task).
- **[Story]**:
  - US1: the learner switches a page to Romanian/English.
  - US2: the teacher writes translations in the builder.
  - US3: activity explanation translations stay secret until earned.
- Paths are relative to the repository root:
  - `BE` = `back-end/src/main/java/com/kuky/backend/lessons`
  - `BT` = `back-end/src/test/java/com/kuky/backend/lessons`
  - `FE` = `front-end/src`

---

## Phase 1: Setup

**Purpose**: The database schema.

- [X] T001 Create `back-end/src/main/resources/db/migration/V61__lesson_text_translations.sql` ([data-model.md](data-model.md) § Schema changes):
  - `ALTER TABLE lesson_pages ADD COLUMN translations JSONB, ADD COLUMN published_translations JSONB;`
  - `ALTER TABLE lesson_page_blocks ADD COLUMN translations JSONB;`
  - `ALTER TABLE lesson_page_published_blocks ADD COLUMN translations JSONB;`
  - No default, no backfill, no CHECK.
  - Header comment: spec 082. `NULL` means no translation; validity is enforced by `Translations.normalize`; the published columns are copied by publish/discard.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Storage, validation, the admin write/read path and the shared front-end types and helpers that every story needs.

### Back end

- [X] T002 [P] Create `BE/service/Translations.java`, a pure `final` class ([research.md](research.md) R3, [data-model.md](data-model.md) § Validation rules):
  - **Constants**: `LANGUAGES = List.of("ro","en")`.
  - **Owner enum**:
    - `PAGE` (`title` 100, `description` 300)
    - `TEXT` (`doc`, rich)
    - `ACTIVITY` (`prompt` 300, `explanation` 300; used for ACTIVITY, FILL_ANSWER, MULTI_BLANK, MATCHING, DRAG_DROP_LINKED)
    - `FLIP_CARD` (`label` 60, `text` 120)
  - **`static Owner ownerOf(String blockType)`**: returns `null` for types without translations.
  - **`static JsonNode of(JsonNode content)`**: returns `content.get("translations")`, or `null`.
  - **`static ObjectNode normalize(Owner owner, JsonNode raw, Map<String,String> originals, JsonNode originalDoc)`**:
    - Drops unknown languages and fields.
    - Plain fields: must be strings (else `IllegalArgumentException`); trimmed; control characters stripped; empty dropped; over the limit → `IllegalArgumentException` with a Spanish message naming the language and field (e.g. "La traducción al rumano de la explicación no puede superar los 300 caracteres.").
    - The `doc` field: goes through `RichTextDocument.normalize`; dropped when `!hasVisibleText`; over 10,000 visible characters → `IllegalArgumentException`.
    - A value whose original is blank or absent → `IllegalArgumentException("No se puede traducir un texto vacío.")`.
    - Returns `null` when nothing remains.
  - **Javadoc**: mirrored by `FE/lib/translations.ts` — keep identical.
- [X] T003 [P] Create `BT/TranslationsTest.java`, covering:
  - unknown languages/fields dropped
  - whitespace-only dropped
  - every per-field limit (at the limit OK, one over → 422 exception)
  - non-string value rejected
  - rich `doc` normalized (unknown node unwrapped, unsafe link removed) and empty doc dropped
  - empty original refused (prompt, description, flip-card `text` with a picture back)
  - everything empty → `null`
  - `ownerOf` for every block type
- [X] T004 Add `JsonNode translations, JsonNode publishedTranslations` to `BE/model/LessonPage.java`. Update `BE/repository/LessonPageRepository.java`:
  - Map both columns in the row mapper.
  - The page update (title/description) also sets `translations`.
  - The publish `UPDATE` sets `published_translations = translations`.
  - The discard `UPDATE` sets `translations = published_translations`.
  - Insert leaves both `NULL` (the theory page created with its lesson too).
- [X] T005 Add `JsonNode translations` to `BE/model/PageBlock.java`. Keep the existing convenience constructors, passing `null`. Then:
  - Add `publicTranslations()`. TEXT and FLIP_CARD return `translations` unchanged. The five activity types return a copy keeping only each language's `prompt` (dropping languages left empty), or `null`. Other types return `null`. Javadoc: the only translations accessor allowed on public paths, the companion of `publicContent()`.
  - In `BE/repository/PageBlockRepository.java`, add `translations` to `BLOCK_COLUMNS` so `copyDraftToPublished`/`copyPublishedToDraft` copy it. Map it in the row mapper for both tables, and set it in the block insert.
  - Add `setTranslations(UUID id, JsonNode translations)`, modelled on `setAudio`: `UPDATE lesson_page_blocks SET translations = CAST(:t AS jsonb), updated_at = now() WHERE id = :id`, writing SQL `NULL` when `translations` is `null`.
  - Leave `updateContent` unchanged. It is shared by the editor save and the activity cleanups (`*.without`), so it must never write `translations`.
- [X] T006 [P] Create `BT/PageBlockPublicTranslationsTest.java`, covering:
  - an ACTIVITY/FILL_ANSWER/MULTI_BLANK/MATCHING/DRAG_DROP_LINKED with `ro.prompt` + `ro.explanation` → only `ro.prompt`
  - explanation-only → `null`
  - TEXT and FLIP_CARD unchanged
  - BUTTON → `null`
- [X] T007 In `BE/service/PageBlockService.java` create and update, after the type's content normalizer:
  - Resolve `Translations.ownerOf(type)`.
  - Build the originals from the **normalized** content: prompt/explanation, `front.label`, and `back.text` only when `back.kind = TEXT`; for TEXT, the doc itself.
  - Call `Translations.normalize(owner, Translations.of(requestContent), …)` and store the result with `blocks.setTranslations(id, …)` on update (and in the insert on create). When the owner is `null`, store `NULL`.
  - Do this under the existing `lockForEdit`, so the draft is marked changed.
  - Group children (`parentId`) go through the same path.
- [X] T008 Add an optional `JsonNode translations` to `BE/dto/LessonPageRequest.java`. In `BE/service/LessonPageService.java`'s page update:
  - Normalize it with `Owner.PAGE` against the request's trimmed title/description (empty description → a description translation is refused).
  - Store it with the title/description. The existing change-marking covers draft state.
  - `LessonPageService.create` ignores `req.translations()`, so a new page always starts with `translations = NULL`.
- [X] T009 [P] Add `JsonNode translations` (`@JsonInclude(NON_NULL)`) to `BE/dto/PageBlockAdminResponse.java`, including children inside groups, and to `BE/dto/LessonPageAdminResponse.java` (draft). Fill them wherever these DTOs are built (`PageBlockService.adminOf`, `LessonPageService`).

### Front end

- [X] T010 [P] Create `FE/lib/translations.ts`:
  - **Types**: `TranslationLanguage = "ro" | "en"`, `ContentLanguage = "es" | TranslationLanguage`, `Translations<F extends string> = Partial<Record<TranslationLanguage, Partial<Record<F, …>>>>`.
  - **Constants** (mirroring `Translations.java`): `TRANSLATION_LANGUAGES`, `LANGUAGE_NATIVE_NAMES` (`es: "Español"`, `ro: "Română"`, `en: "English"`), `PAGE_TITLE_TRANSLATION_MAX_LENGTH`, etc. Reuse the existing `*_MAX_LENGTH` constants of `lib/pageBlocks.ts` where they exist.
  - **`pick(translations, lang, field, original)`**: returns `{ value, lang }`, where `lang` is the language actually shown.
  - **`pageLanguages(page, { isTheory })`**: implements [research.md](research.md) R5. Checks the page title (skipped on theory) and description, and top-level + group-child TEXT/FLIP_CARD/activity-prompt translations; returns a `Set<TranslationLanguage>`.
  - **`filledLanguages(translations)`**: for badges.
  - **`cleanTranslations(translations)`**: trims and drops empty values, mirroring the server.
- [X] T011 [P] Add `translations?: … | null` to the page and block types in `FE/lib/lessons.ts` (public lesson view), `FE/lib/lessonPages.ts` (admin page, page update input) and `FE/lib/pageBlocks.ts` (admin and public block types, check/reveal result types). The check/reveal types also get `explanationTranslations?: Partial<Record<TranslationLanguage,string>>`.

**Checkpoint**: Translations can be saved through the admin API, are returned to the admin, and survive publish/discard.

---

## Phase 3: User Story 1 — Learner switches a page to Romanian or English (Priority: P1) 🎯 MVP

**Goal**: Visitors on a published page with visible translations get the flag drop-down. Choosing a language swaps every translated text in place, and the choice lasts for the lesson visit.

**Independent Test**: Save a Romanian subtitle and a text-block translation through the admin API, then publish. Open `/lecciones/{id}` signed out, switch to RO and back to ES, and change pages (quickstart scenarios 3, 4, 6, 7).

### Tests for User Story 1

- [X] T012 [US1] Create `BT/LessonTextTranslationsIntegrationTest.java` with public-shape tests:
  - The page's published translations appear in `GET /api/v1/lessons/{id}`.
  - TEXT and FLIP_CARD translations are sent in full.
  - An activity's translations contain `prompt` only, with no `explanation` anywhere in the JSON.
  - Draft-only changes are invisible until publish, and discard restores them.
  - A non-playable activity and an incomplete flip card are absent together with their translations.
  - `translations` is omitted on blocks without any.

### Implementation for User Story 1

- [X] T013 [US1] Back end, public read:
  - Add `JsonNode translations` (`@JsonInclude(NON_EMPTY)`) to `BE/dto/PageBlockResponse.java` and `BE/dto/LessonPageResponse.java`.
  - In `BE/service/PublicPageAssembler.java`, set each block's (and group child's) translations from `publicTranslations()` when `adminContent` is false and from `translations()` in the draft preview.
  - In `BE/service/LessonPageService.java`, `getLessonView` sets the page translations from `publishedTranslations`, and the preview builder (`GET /admin/lesson-pages/{id}/preview`) from the draft `translations`.
- [X] T014 [P] [US1] Create `FE/components/lessons/LanguageFlag.tsx`: `LanguageFlag({ lang, className })` renders three small inline SVGs with `aria-hidden` (R7):
  - Spain: red/yellow/red horizontal 1:2:1
  - Romania: blue/yellow/red vertical
  - United Kingdom: a simplified Union Jack
  
  Rounded corners and a 1px subtle border, sized for the title-line icon button.
- [X] T015 [P] [US1] Create `FE/components/lessons/LessonLanguageContext.tsx` with `LessonLanguageProvider` (`useState<ContentLanguage>("es")`) and `useLessonLanguage()`:
  - Returns `{ selected, setSelected }`.
  - Add a `usePageLanguage(offered: Set)` helper returning `{ effective, offered, choose }`, with effective = `offered.has(selected) ? selected : "es"` (R6).
  - Outside a provider it returns `es` (so the builder's own block previews stay Spanish).
- [X] T016 [US1] Create `FE/components/lessons/LanguageSwitch.tsx` (depends on T014, T015):
  - Shadcn `DropdownMenu`. The trigger is a ghost icon button with the effective language's `LanguageFlag`; `aria-label`/`title` = `t("lessonView.textLanguage", { name })`.
  - The content is a `DropdownMenuRadioGroup` with Español + offered languages, each a `LanguageFlag` + native name.
  - Renders nothing when `offered` is empty. Same size as `AudioMuteToggle`.
- [X] T017 [P] [US1] Add i18n keys to `FE/i18n/locales/es.ts`, `ro.ts` and `en.ts`: `lessonView.textLanguage` ("Idioma del texto: {{name}}" / "Limba textului: {{name}}" / "Text language: {{name}}") and `lessonView.textLanguageMenu`.
- [X] T018 [US1] Update `FE/routes/lecciones.$lessonId.tsx`:
  - Wrap the lesson content in `<LessonLanguageProvider key={lessonId}>` **outside** the per-page `PageAudioProvider key={page.id}` and `PageCompletionProvider`, so switching language never remounts page state and the choice survives `?pagina=` changes.
  - Compute `offered = pageLanguages(page, { isTheory })` and render `<LanguageSwitch offered={offered} />` in the title line before `AudioMuteToggle` and the close X.
  - Render the page title and subtitle through `pick` with `lang` set on the element when translated. Theory lessons: the lesson description stays Spanish (not translatable).
- [X] T019 [US1] In `FE/components/lessons/BlockRenderer.tsx`, for `TEXT`, render `<RichTextDocument doc={picked.value} />` inside a wrapper with `lang` set when translated. This covers top level and group children (`GroupBlockView` goes through the same renderer).
- [X] T020 [P] [US1] In `FE/components/lessons/FlipCardBlockView.tsx`, show the front label and the back text through `pick` (fields `label`/`text`), with `lang` on the translated element; the `aria-live` back announcement uses the shown text. Turning state is unaffected by a switch.
- [X] T021 [P] [US1] In `FE/components/lessons/ActivityBlockView.tsx`, `FillAnswerBlockView.tsx`, `MultiBlankBlockView.tsx`, `MatchingBlockView.tsx` and `LinkedDragDropBlockView.tsx`, render the prompt through `pick(block.translations, effective, "prompt", content.prompt)`, with `lang` when translated. An empty Spanish prompt still renders no heading.
- [X] T022 [US1] Update `FE/routes/panel_.vista-previa.$pageId.tsx`: wrap the previewed page in `LessonLanguageProvider` and show `LanguageSwitch` in its title line (offered from the preview data). Title, subtitle and blocks pick as on the public page.

**Checkpoint**: The learner-facing switch is fully functional with API-saved translations (MVP).

---

## Phase 4: User Story 2 — Teacher adds translations in the page builder (Priority: P1)

**Goal**: A collapsible **Traducciones** section (Rumano / Inglés tabs) inside each existing editor, the empty-original warning, and "RO · EN" badges on block cards. Saved with draft/publish.

**Independent Test**: Quickstart scenarios 1 and 2: write translations in each editor, reload, check badges and preview, empty a subtitle with a translation and confirm the warning.

### Tests for User Story 2

- [X] T023 [US2] Extend `BT/LessonTextTranslationsIntegrationTest.java` with admin write tests:
  - `PUT /admin/lesson-pages/{id}` with translations is returned and marks the page `CHANGED`; without the field, translations are cleared.
  - Block create/update with `content.translations` for TEXT, FLIP_CARD and each activity type is stored outside `content` (the stored content has no `translations` key) and returned; a BUTTON ignores it.
  - Each 422 case: over limit, empty original, a `text` translation on a picture-back card, non-string.
  - Group-child TEXT translations work.
  - Unlinking a deleted button from an activity keeps the activity's translations.
  - A `POST /admin/lessons/{id}/pages` with `translations` creates the page without them.

### Implementation for User Story 2

- [X] T024 [P] [US2] Extract the Tiptap editor (extensions, toolbar, `immediatelyRender: false`, visible-length counter) from `FE/components/admin/lessons/TextBlockEditor.tsx` into `FE/components/admin/lessons/RichTextField.tsx` (`value`, `onChange`, `ariaLabel`, `maxLength`), and use it in `TextBlockEditor` for the Spanish doc. No behaviour change.
- [X] T025 [US2] Create `FE/components/admin/lessons/TranslationFields.tsx` (depends on T024):
  - **Props**: `{ label, original, value: Partial<Record<TranslationLanguage, string | RichTextDoc>>, onChange, kind: "plain" | "multiline" | "rich", maxLength }`.
  - **Layout**: a Shadcn `Collapsible` with the header "Traducciones" plus a "RO · EN" summary of the filled languages, collapsed by default when empty. Inside, `Tabs` "Rumano" / "Inglés", each with `Input`, `Textarea` (with counter and `maxLength`) or `RichTextField`, plus `lang` on the input.
  - **Empty original**: disabled with the hint "Escribe primero el texto en español" when `original` is empty.
- [X] T026 [P] [US2] Create `FE/components/admin/lessons/TranslationBadge.tsx`: a small outline badge showing `filledLanguages(translations)` joined as "RO · EN"; renders nothing when empty.
- [X] T027 [P] [US2] Add i18n keys (es/ro/en) to `FE/i18n/locales/*.ts` for the editor UI:
  - section title and tabs
  - the disabled hint
  - the empty-original warning "Se eliminarán las traducciones de este texto."
  - its confirm/cancel labels
- [X] T028 [US2] `FE/components/admin/lessons/PageDetailsForm.tsx`:
  - Add `TranslationFields` under the title (plain, 100) and the subtitle (multiline, 300).
  - Include `translations` (cleaned) in the save. Extend the page update call in `FE/lib/lessonPages.ts` to send it.
  - If the subtitle is being emptied while it has translations, show the inline warning and drop those translations on the confirmed save.
  - Include translations in the dirty check used by the leave-page guard.
  - On theory lessons (`lessonKind = THEORY` from `GET /admin/lesson-pages/{id}`), do not show **Traducciones** under the title, because visitors never see a theory page's title. The subtitle keeps its section.
- [X] T029 [US2] `FE/components/admin/lessons/TextBlockEditor.tsx`: add `TranslationFields kind="rich"`. `onSave` passes `{ doc, translations }`, and the dirty check includes translations.
- [X] T030 [P] [US2] `FE/components/admin/lessons/FlipCardBlockEditor.tsx`:
  - Add `TranslationFields` for the front label (60) and, when the back is text, the back text (120).
  - Switching the back to a picture, or emptying a field, triggers the warning and drops that field's translations.
  - Translations travel in `onSave`.
- [X] T031 [P] [US2] In `FE/components/admin/lessons/ActivityDetailsEditor.tsx`, `FillAnswerEditor.tsx`, `MultiBlankEditor.tsx`, `MatchingEditor.tsx` and `LinkedDragDropEditor.tsx`, add `TranslationFields` under the instruction (300) and the explanation (300), with the empty-original warning. Translations travel in `onSave`.
- [X] T032 [US2] `FE/components/admin/lessons/PageContentEditor.tsx`:
  - Each translatable `save*` handler sends `translations` inside the request content: `save(doc)` becomes `{...doc, translations}`, plus `saveFlipCard`, `saveActivityDetails`, `saveFillAnswer`, `saveMultiBlank`, `saveMatching`, `saveLinkedDragDrop` ([research.md](research.md) R9).
  - Editors receive `initialTranslations` from the admin block.
  - Show `TranslationBadge` on TEXT, FLIP_CARD and activity block cards (and group children).

**Checkpoint**: The teacher can write, publish and preview translations end to end.

---

## Phase 5: User Story 3 — Translations of activity texts stay fair (Priority: P2)

**Goal**: Explanation translations reach the learner only with a correct check or a reveal, and they follow later language switches.

**Independent Test**: Quickstart scenario 5. Inspect the network: no explanation in the lesson JSON or on a wrong check; `explanationTranslations` appears on a correct check and the shown explanation follows the switch.

### Tests for User Story 3

- [X] T033 [US3] Extend `BT/LessonTextTranslationsIntegrationTest.java`:
  - For each activity type, a wrong `check` has no `explanationTranslations` and a correct `check` has the translations next to `explanation`.
  - `reveal` (fill-in, matching) includes them.
  - An explanation-less activity has no `explanationTranslations` even with prompt translations.
  - Translations from the draft never leak before publish.

### Implementation for User Story 3

- [X] T034 [US3] Back end: add `Map<String,String> explanationTranslations` (`@JsonInclude(NON_EMPTY)` on the field) to `BE/dto/CheckAnswerResponse.java` and `BE/dto/RevealAnswerResponse.java`, keeping the existing convenience constructors. In `BE/service/PageBlockService.java`, every branch that sets `explanation` (the `check` dispatch for ACTIVITY, FILL_ANSWER, MULTI_BLANK, MATCHING, DRAG_DROP_LINKED, and `reveal`) also sets the published block's per-language `explanation` translations. All other branches leave it null.
- [X] T035 [US3] Front end:
  - In `FE/components/lessons/ActivityContext.tsx`, `FillAnswerContext.tsx`, `MultiBlankContext.tsx`, `MatchingContext.tsx` and `LinkedDragDropContext.tsx`, keep `explanationTranslations` with the stored correct/revealed status.
  - The local checks used by the preview build `explanationTranslations` from the admin block's `translations` (`*Actions` / `multiBlankCheck` local paths in `FE/lib/pageBlocks.ts` and the contexts).
  - In the five `*BlockView.tsx` files, render the explanation through `pick(status.explanationTranslations, effective, …, status.explanation)`, with `lang` when translated, so it follows later switches without a request.

**Checkpoint**: All three stories work; answer secrecy is unchanged.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T036 [P] Update `CLAUDE.md`:
  - Add a **Lesson text translations** bullet under Back-end key notes covering: the columns, the `Translations` normalizer and its mirrors, `publicTranslations()` as the public accessor, `explanationTranslations` only with an explanation, publish/discard copying, the content-only update rule, and that an update without `translations` clears them.
  - Mention the flag drop-down and the lesson-visit lifetime in the `/lecciones/{id}` and `/panel` rows of "Current pages".
- [X] T037 [P] Run `npm run lint`, `npm run format` and `npm run build` in `front-end/`, and `./gradlew build` in `back-end/`; fix any issue.
- [ ] T038 Browser verification per the constitution: run quickstart scenarios 1–7 against `npm run dev` + the local back end, including the mobile preset (title line fits) and keyboard/screen-reader checks of the switch. Capture screenshots of the switch closed and open.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001)** → **Foundational (T002–T011)** → user stories.
- **US1 (T012–T022)** depends only on Foundational; translations can be seeded through the admin API.
- **US2 (T023–T032)** depends on Foundational. Its preview check (T022) is nicer after US1 but not required.
- **US3 (T033–T035)** depends on Foundational. Its front-end part (T035) uses `pick` and the language context from US1 (T015, T021).
- **Polish (T036–T038)** comes after all stories.

### Within the Foundational phase

- T002 → T007, T008 (the services use the normalizer).
- T004, T005 → T007, T008, T009.
- T010, T011 are independent of the back end.

### Parallel opportunities

- **Foundational**: T002, T003, T006, T009, T010 and T011 touch different files.
- **US1**: T014, T015 and T017 together; then T020 and T021 in parallel with T018/T019.
- **US2**: T024, T026 and T027 together; then T030 and T031 in parallel after T025.
- **US1 and US2** can be built side by side once Foundational is done (the files don't overlap except i18n locales: T017 and T027 edit the same files, so do them one after the other).

## Parallel Example: User Story 1

```text
T014 LanguageFlag.tsx        |  T015 LessonLanguageContext.tsx  |  T017 i18n keys
        → T016 LanguageSwitch.tsx
T018 route  |  T019 BlockRenderer  |  T020 FlipCardBlockView  |  T021 five activity views
```

## Parallel Example: User Story 2

```text
T024 RichTextField.tsx  |  T026 TranslationBadge.tsx  |  T027 i18n keys
        → T025 TranslationFields.tsx
T028 PageDetailsForm  |  T029 TextBlockEditor  |  T030 FlipCardBlockEditor  |  T031 five activity editors
        → T032 PageContentEditor
```

## Implementation Strategy

### MVP first (User Story 1)

1. Phases 1–2: the schema, normalizer and admin API.
2. Phase 3: learners can read translations that were saved through the API.
3. **Stop and validate** with quickstart scenarios 3, 4, 6 and 7.

### Incremental delivery

1. **+ US2**: Paula authors translations herself in the builder (the feature becomes usable without the API).
2. **+ US3**: translated explanations, with no secrecy regression.
3. **Polish**: docs, lint/build and full browser verification.
