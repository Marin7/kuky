# Research: Page Vocabulary Cards

All Technical Context items were resolvable from the codebase. Decisions below.

## R1 — Storage: JSONB column pair on `lesson_pages`

- **Decision**: Add `vocabulary JSONB NOT NULL DEFAULT '[]'` (draft) and `published_vocabulary JSONB NOT NULL DEFAULT '[]'` (published) to `lesson_pages`.
- **Rationale**:
  - The page's own draft/publish already works this way for `title`/`description` vs `published_title`/`published_description`.
  - `LessonPageRepository.publishText` / `restoreText` already copy the page columns in one `UPDATE`, and they copied spec 082's `translations` pair the same way. Adding `vocabulary` there makes Publicar, Descartar cambios and Vista previa include it for free (FR-006).
  - At most 20 short words per page means no querying inside the list.
  - Deleting a page removes its vocabulary automatically (FR-007).
- **Alternatives considered**: A `lesson_page_vocabulary` table plus a published mirror table. It gives per-row ids and CRUD, but it doubles the publish/discard copying (as for blocks) and adds two tables, a repository and FKs for 20 strings. Rejected under Simplicity First.

## R2 — API: one "replace the draft list" endpoint

- **Decision**: `PUT /api/v1/admin/lesson-pages/{id}/vocabulary` with `{words:[{id?, es, ro, en}]}` replaces the whole draft list and returns the updated `LessonPageAdminResponse` (status and `vocabulary`).
- **Rationale**:
  - Inline per-row saving (clarification Q3) maps onto it easily. The client keeps the **saved** list and, to save one row, sends the saved list with just that row replaced or appended. Other rows' unsaved edits are not sent.
  - Delete and up/down send the saved list without the row, or reordered.
  - The endpoint is separate from `PUT /lesson-pages/{id}` (title/description), so saving page details never touches vocabulary and vice versa.
- **Concurrency**: the service takes `LessonPageRepository.lockPage` and saves last-write-wins, like block edits. There is one teacher.
- **Alternatives considered**: per-word POST/PUT/DELETE/reorder endpoints. That is four endpoints and id-addressed JSON mutation for no user-visible gain. Rejected.

## R3 — Word ids

- **Decision**: Each stored word has an `id` (UUID string). A word sent without an `id` gets a fresh one. A sent `id` is kept if it is a valid UUID not used twice in the request; otherwise it is replaced by a fresh one, which is lenient and harmless.
- **Rationale**: Stable React keys and row identity for the inline editor (which row was saved, which row is dirty). Ids are not referenced elsewhere, so there is no FK.

## R4 — Validation rules (`Vocabulary.normalize`, pure)

- Each text is trimmed, internal whitespace runs are collapsed to one space, and control characters are removed.
- `es` must be 1–60 characters. `ro` and `en` must be 0–60 characters, and empty is stored as `""`.
- At least one of `ro`/`en` must be non-empty.
- `es` is unique per list, compared by `lower(trim(collapse(es)))` with `Locale.ROOT`. Accents count, so *papá* ≠ *papa*.
- A list may hold at most 20 words.
- Failures throw `IllegalArgumentException` with a Spanish message naming the problem and the word's position ("Palabra 3: falta la traducción…", "«el pasillo» ya está en la lista", "Máximo 20 palabras por página"). `GlobalExceptionHandler` maps this to **422 `VALIDATION_ERROR`**, the house rule for domain validation. A missing or non-array `words` is a 400 bean-validation error.
- Mirrored in `front-end/src/lib/vocabulary.ts` as `VOCABULARY_MAX_WORDS = 20`, `VOCABULARY_TEXT_MAX = 60`, `vocabularyKey()` and `validateVocabularyWord()`. Keep identical.

## R5 — Draft-changed flag

- **Decision**: `updateVocabulary` calls `markDraftChanged` only when the normalized list differs from the stored draft (JSON equality). Saving an unchanged row therefore does not turn a published page into "Cambios sin publicar".
- **Rationale**: A small kindness, and the comparison is cheap. Everything else follows the existing rules.

## R6 — Removing spec 082

- **Decision**: Delete the spec-082 code outright, without a feature flag:
  - **Back end**: `Translations` and its tests; the `translations` parameter and field on `LessonPageRequest`, `LessonPage`, `PageBlock`, the responses and the repositories; `setTranslations`; the `BLOCK_COLUMNS` entry; `publicTranslations()`; and `explanationTranslations` on check/reveal.
  - **Front end**: `lib/translations.ts`, `LanguageSwitch`, `LessonLanguageContext`, `TranslatedText`, `TranslationFields`, `TranslationBadge`, the `translations` props on the editors and views, and the i18n keys.
  - **Kept**: `RichTextField` (the Tiptap extraction from `TextBlockEditor`, which is a neutral refactor) and `LanguageFlag`, repurposed (R8).
  - A request that still carries `content.translations` is accepted and the key ignored, because the content normalizers whitelist keys.
- **Migration**: `V62__page_vocabulary.sql` drops the four columns (FR-018: permanent discard; clarification Q2). V61 stays in history, because Flyway migrations are never edited.
- **Rationale**: Clarification Q2 asked for both systems not to coexist. Spec 082 exists only on `release/v2`, so no production data is lost.
- **Alternatives considered**: `git revert a72002f`. It conflicts with later commits (exam merges, CLAUDE.md) and would also undo the `RichTextField` refactor. A targeted removal is clearer.

## R7 — Learner UI

- `VocabularySection` is a Shadcn `Collapsible` that starts closed. Its trigger is a button "Vocabulario (N)" with `aria-expanded`, and it renders nothing when the list is empty.
- It is placed after the blocks in the page card, for regular pages, theory lessons and Vista previa alike. It sits inside the existing `key={page.id}` subtree, so the toggle and the cards reset on page change, revisit and reload (FR-008, FR-011).
- `VocabularyWordRow` shows the Spanish word (`lang="es"`) and then the cards, always Romanian first and then English (FR-009). On narrow screens it wraps: the word on its own line and the cards below.
- `VocabularyFlagCard` is a `<button type="button" aria-pressed>` with the same CSS 3D flip classes as `FlipCardBlockView` (`perspective`, `transform-3d`, `rotate-y-180`, `backface-hidden`, `motion-reduce:transition-none`).
  - The front shows `LanguageFlag` large. The back shows the translation in `<span lang="ro|en">`.
  - Its `aria-label` comes from i18n: "Traducción al rumano de «{word}»" / "Traducción al inglés de «{word}»".
  - The revealed text sits in a polite live region.
  - It has a small fixed size, and long translations wrap with `break-words`.
- It is independent of `PageCompletionProvider` (FR-013): it never reports done and never gates Continuar.

## R8 — Flags

- **Decision**: `LanguageFlag` keeps its inline SVG approach, because Windows has no flag emoji. It changes to `lang: "ro" | "en"`: Romania (blue/yellow/red vertical tricolour), and the United States for `en` as asked. The US flag is a simplified SVG (13 stripes, blue canton, stars as a small dot pattern) that stays legible at card size. The Spain flag is dropped, since there is no Spanish option any more.

## R9 — Builder UI

- `VocabularyEditor` sits at the bottom of `panel_.paginas.$pageId.tsx`, below `PageContentEditor`, and receives the admin page's `vocabulary`.
- It shows one `VocabularyRowEditor` per saved word, plus new unsaved rows added with **Añadir palabra**. The add button is disabled at 20, with a hint naming the limit.
- A row has `es` / `ro` / `en` inputs with counters and `maxLength = 60`, and inline validation errors from `validateVocabularyWord`.
  - **Guardar** is enabled only when the row is dirty and valid; **Cancelar** reverts it, and an unsaved new row is removed.
  - Up/down buttons are disabled on unsaved rows and at the ends. Delete asks for confirmation with an `AlertDialog`.
- The editor reports `onDirtyChange(anyRowDirty)`. The route ORs it into `dirty`, so the existing `useBlocker`/`beforeunload` guard and `PublishBar blocked` cover it (FR-005).
- After each save, the route updates its admin page state from the response, which refreshes the status badge and the saved list.
- Server errors (422 messages) are shown on the row.
