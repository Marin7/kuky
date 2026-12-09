# Implementation Plan: Page Vocabulary Cards (replaces whole-text translations)

**Branch**: `084-page-vocabulary-cards` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/084-page-vocabulary-cards/spec.md`

## Summary

Each lesson page gets an ordered list of up to 20 **vocabulary words**: a Spanish word or expression plus an optional Romanian and an optional English translation, with at least one translation. The teacher edits them inline in a **Vocabulario** section at the bottom of the page builder. Learners see a collapsed **Vocabulario (N)** toggle under the page content. Opened, each word shows its Spanish text and one flip card per translation: the Romanian flag card and the United States flag card. A card turns over on click to reveal the translation.

At the same time, everything spec 082 added is removed: the language drop-down, the per-text translations in the back end and the builder, and their data.

Technical approach:

- **Back end**:
  - Store the list as a JSONB array on `lesson_pages`, in a draft `vocabulary` / published `published_vocabulary` pair. This is exactly the pattern of the page title/description draft/publish pair.
  - Publish and discard copy it in the existing `publishText` / `restoreText` statements.
  - One pure normalizer, `Vocabulary.normalize`, validates and assigns ids.
  - One new teacher endpoint, `PUT /api/v1/admin/lesson-pages/{id}/vocabulary`, replaces the whole draft list.
  - Public, preview and admin page responses carry the list.
  - Migration `V62` drops the four spec-082 `translations` columns and adds the two vocabulary columns.
- **Front end**:
  - `lib/vocabulary.ts` holds the types, the limits mirrored from the back end and pure validation.
  - Learner components: `VocabularySection` (Shadcn `Collapsible`), `VocabularyWordRow` and `VocabularyFlagCard`, which uses the flip-card CSS 3D technique of `FlipCardBlockView`, plus `LanguageFlag` reduced to Romania and the United States.
  - Builder: a `VocabularyEditor` with inline rows saved one at a time, reporting dirty state to the builder route's existing leave-page guard and Publicar blocking.
  - Spec 082's front-end modules are deleted and the editors go back to plain fields. The `RichTextField` extraction is kept.

## Technical Context

**Language/Version**: Java 21 (back end), TypeScript 5 strict (front end)

**Primary Dependencies**: Spring Boot 3.5 (Web, Security, JDBC), Flyway 11; React 19, TanStack Start/Router, TailwindCSS 4, Shadcn UI (`Collapsible`, `Input`, `Button`, `AlertDialog` already in `components/ui`). **No new dependency.**

**Storage**: PostgreSQL 18. Migration `V62__page_vocabulary.sql`:

- Drops `lesson_pages.translations`, `lesson_pages.published_translations`, `lesson_page_blocks.translations` and `lesson_page_published_blocks.translations`. This permanently discards spec-082 data (FR-018).
- Adds `lesson_pages.vocabulary JSONB NOT NULL DEFAULT '[]'` and `lesson_pages.published_vocabulary JSONB NOT NULL DEFAULT '[]'`.

**Testing**:

- JUnit `VocabularyTest` for the pure normalizer: limits, trimming, at-least-one translation, duplicates, id assignment.
- Spring integration test `PageVocabularyIntegrationTest`: save, draft flag, publish, discard, preview, public shape, 422 cases and teacher-only access. Runs in CI against a throwaway Postgres.
- The spec-082 tests are deleted, and the existing lesson/check/reveal integration tests are adjusted so they no longer expect `translations` / `explanationTranslations`.
- Front end: `npm run lint` + `npm run build`, plus browser verification with the quickstart scenarios (constitution).

**Target Platform**: Linux server (API); evergreen browsers including Windows (inline SVG flags, no emoji) and iOS Safari.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**: Turning a card is a local state change, so the translation shows well under 0.5 s (SC-002). The public lesson JSON grows by at most 20 short words per page (≈ 3 KB).

**Constraints**:

- Vocabulary is not secret, so the published list ships with the lesson (FR-014).
- Card and toggle state is page-visit state only, reset through the existing `key={page.id}` subtree (FR-011, FR-008).
- Removing spec 082 must not weaken activity answer secrecy: `publicContent()` stays the only content accessor on public paths.

**Scale/Scope**:

- One teacher and a few hundred pages, with ≤ 20 words per page.
- Back end: 1 new normalizer, 1 DTO pair and 1 endpoint. About 15 files are touched for the 082 removal, and 1 class plus 3 tests are deleted.
- Front end: about 5 new modules and components, about 8 spec-082 modules deleted, and about 15 files reverted to plain fields.

No `NEEDS CLARIFICATION` remains; see [research.md](./research.md) (R1–R9).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|-----------|--------|
| **I. Simplicity First** | The design adds no table and no dependency. A JSONB column pair follows the existing page title/description draft/publish copy, behind one replace-the-list endpoint and one pure normalizer. Net code shrinks, because spec 082's normalizer, accessors, contexts and editor sections are deleted. A rows table with per-word CRUD was rejected as more machinery than 20 plain strings need (R1, R2). | ✅ |
| **II. Component-Driven UI** | Every piece is a named component: `VocabularySection`, `VocabularyWordRow`, `VocabularyFlagCard`, `LanguageFlag`, `VocabularyEditor`, `VocabularyRowEditor`. They are built on Shadcn `Collapsible`/`Input`/`Button`/`AlertDialog`, and the flip uses Tailwind classes with no DOM manipulation. | ✅ |
| **III. Evolution-Ready Architecture** | Types, API call and limits live in `lib/vocabulary.ts`. The back-end rules live in a pure `Vocabulary` class mirrored by the front end, following the house "keep identical" pattern. | ✅ |
| Development workflow | UI is verified in a running browser with the quickstart scenarios. The branch was named by the git extension. Spec-082 code is deleted rather than left dead. | ✅ |

The constitution lists Bun, but the repository uses npm. This mismatch predates this feature and does not affect it.

**Post-design re-check (after Phase 1)**: still passing. The data model is two columns (net −2), the contracts add one endpoint and one field and remove the 082 fields, and the UI reuses existing primitives and the flip-card technique.

## Project Structure

### Documentation (this feature)

```text
specs/084-page-vocabulary-cards/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # Phase 1 output
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
back-end/src/main/
├── resources/db/migration/
│   └── V62__page_vocabulary.sql                      # NEW: drop 082 columns, add vocabulary pair
└── java/com/kuky/backend/lessons/
    ├── controller/LessonPageAdminController.java     # + PUT /lesson-pages/{id}/vocabulary
    ├── dto/
    │   ├── VocabularyWordDto.java                    # NEW {id, es, ro, en}
    │   ├── UpdateVocabularyRequest.java              # NEW {words:[…]}
    │   ├── LessonPageAdminResponse.java              # translations → vocabulary (draft)
    │   ├── LessonPageResponse.java                   # translations → vocabulary (published)
    │   ├── LessonPagePreviewResponse.java            # translations → vocabulary (draft)
    │   ├── LessonPageRequest.java                    # − translations
    │   ├── PageBlockResponse / PageBlockAdminResponse# − translations
    │   ├── CheckAnswerResponse / RevealAnswerResponse# − explanationTranslations
    ├── model/LessonPage.java, PageBlock.java         # − translations; LessonPage + vocabulary pair
    ├── repository/LessonPageRepository.java          # publishText/restoreText copy vocabulary; updateVocabulary
    ├── repository/PageBlockRepository.java           # − translations in BLOCK_COLUMNS, − setTranslations
    ├── service/Vocabulary.java                       # NEW pure normalizer
    ├── service/LessonPageService.java                # updateVocabulary; responses; − Translations
    ├── service/PageBlockService.java                 # − translations handling
    ├── service/PublicPageAssembler.java              # − translations
    └── service/Translations.java                     # DELETED
back-end/src/test/java/com/kuky/backend/lessons/
    ├── VocabularyTest.java                           # NEW
    ├── PageVocabularyIntegrationTest.java            # NEW
    └── TranslationsTest, PageBlockPublicTranslationsTest,
        LessonTextTranslationsIntegrationTest         # DELETED

front-end/src/
├── lib/vocabulary.ts                                 # NEW types, limits, validate, API call
├── lib/lessonPages.ts                                # translations → vocabulary
├── lib/pageBlocks.ts                                 # − translations fields
├── lib/translations.ts                               # DELETED
├── components/lessons/
│   ├── VocabularySection.tsx                         # NEW collapsible "Vocabulario (N)"
│   ├── VocabularyWordRow.tsx                         # NEW Spanish word + cards
│   ├── VocabularyFlagCard.tsx                        # NEW flip card with flag front
│   ├── LanguageFlag.tsx                              # ro + us only
│   ├── LanguageSwitch, LessonLanguageContext,
│   │   TranslatedText                                # DELETED
│   └── *BlockView / *Context / RichTextDocument      # back to plain Spanish text
├── components/admin/lessons/
│   ├── VocabularyEditor.tsx                          # NEW section with inline rows
│   ├── VocabularyRowEditor.tsx                       # NEW one row: es/ro/en, save, up/down, delete
│   ├── TranslationFields, TranslationBadge           # DELETED
│   └── PageDetailsForm, TextBlockEditor, FlipCardBlockEditor,
│       5 activity editors, PageContentEditor         # − translations
├── routes/lecciones.$lessonId.tsx                    # − language switch; + VocabularySection
├── routes/panel_.vista-previa.$pageId.tsx            # − language switch; + VocabularySection
├── routes/panel_.paginas.$pageId.tsx                 # + VocabularyEditor, vocabularyDirty in guard
└── i18n/locales/{es,ro,en}.ts                        # − 082 keys; + lessonVocabulary / pageVocabulary keys
```

**Structure Decision**: The existing web-application layout is kept. Vocabulary lives inside the `lessons` package and the `components/lessons` / `components/admin/lessons` folders, like every other page feature.

## Complexity Tracking

No constitution violations.
