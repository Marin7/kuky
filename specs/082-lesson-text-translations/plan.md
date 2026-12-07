# Implementation Plan: Optional Translations of Lesson Page Texts

**Branch**: `082-lesson-text-translations` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/082-lesson-text-translations/spec.md`

## Summary

The teacher can give these lesson page texts an optional Romanian and/or English translation:

- page title and page subtitle
- text blocks
- activity instructions and explanations
- flip-card front label and back text

Each text is optional on its own and for each language. Learners on a page with visible translations get a flag drop-down in the lesson title line, before the mute toggle and the close X. Choosing Română or English swaps every translated text in place. The choice lasts for the lesson visit, and the learner can go back to Español at any time.

Technical approach, following the column-not-content pattern of specs 080/081:

- **Back end**:
  - A nullable `translations JSONB` column on both block tables, copied by publish/discard through `BLOCK_COLUMNS`.
  - A `translations`/`published_translations` pair on `lesson_pages`.
  - One pure `Translations` normalizer: a whitelist per owner type, the same limits as the originals, rich text through `RichTextDocument.normalize`, and refusal for an empty original.
  - Translations arrive inside the existing request bodies, so there is no new endpoint.
  - Public responses add translations, but an activity's **explanation** translations leave the server only with a correct `check`/`reveal`, as `explanationTranslations`.
- **Front end**:
  - A route-level `LessonLanguageProvider` keyed by lesson id.
  - A pure `pick()` / `pageLanguages()` in `lib/translations.ts`.
  - A `LanguageSwitch` drop-down with inline SVG flags.
  - A reusable `TranslationFields` (Collapsible + Rumano/Inglés tabs) in the page-details, text, activity and flip-card editors.

## Technical Context

**Language/Version**: Java 21 (back end), TypeScript 5 strict (front end)

**Primary Dependencies**: Spring Boot 3.5 (Web, Security, JDBC), Flyway 11; React 19, TanStack Start/Router, TailwindCSS 4, Shadcn UI (`DropdownMenu`, `Collapsible`, `Tabs` are already in `components/ui`), Tiptap (already used by the builder). **No new dependency.**

**Storage**: PostgreSQL 18. Migration `V61__lesson_text_translations.sql` adds four nullable JSONB columns:

- `lesson_page_blocks.translations`
- `lesson_page_published_blocks.translations`
- `lesson_pages.translations`
- `lesson_pages.published_translations`

**Testing**:

- JUnit: `TranslationsTest` (pure normalizer) and `PageBlockPublicTranslationsTest` (secrecy accessor).
- Spring integration: `LessonTextTranslationsIntegrationTest` covers save, publish, discard, public shape, check/reveal, and the 422 cases. Runs in CI against a throwaway Postgres.
- Front end: lint + build and browser verification (constitution).

**Target Platform**: Linux server (API); current evergreen browsers, including Windows (where emoji flags do not render, so SVG flags are used) and iOS Safari.

**Project Type**: Web application (`back-end/` + `front-end/`)

**Performance Goals**:

- Switching language is a pure re-render with no request: under 0.5 s, effectively instant (SC-002).
- The public lesson JSON grows only by the translated texts.

**Constraints**:

- Answer secrecy is unchanged. The only accessor allowed on public paths stays `publicContent()`, plus the new `publicTranslations()`, which keeps only an activity's `prompt`.
- Learner in-page state survives a switch (no remount).
- Lesson texts only: the site UI language is untouched.
- `ro`/`en` only.

**Scale/Scope**:

- One teacher and a few hundred pages; translations are a few KB per page.
- About 3 new back-end classes plus changes to about 10 existing ones.
- About 6 new front-end components/modules plus changes to about 15 existing ones.

No open questions remain in the Technical Context. The design decisions are in [research.md](./research.md) (R1–R11).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Assessment | Status |
|-----------|-----------|--------|
| **I. Simplicity First** | No new dependency, endpoint or table. Four nullable columns, one pure normalizer and one public accessor. A single JSON shape is used for every owner. The language state is plain `useState` keyed by lesson; nothing is persisted. A separate translations table and a `?lang=` parameter were rejected as more complex (R1, R4). | ✅ |
| **II. Component-Driven UI** | Each piece is a named component: `LanguageSwitch`, `LanguageFlag`, `LessonLanguageProvider`, `TranslationFields`, `RichTextField`, `TranslationBadge`. They are built on Shadcn `DropdownMenu`/`Collapsible`/`Tabs`. The flags are React SVG components, with no DOM manipulation. | ✅ |
| **III. Evolution-Ready Architecture** | API types and calls stay in `lib/lessons.ts` / `lib/lessonPages.ts` / `lib/pageBlocks.ts`. Pure language logic (`pick`, `pageLanguages`, limits) lives in `lib/translations.ts`. | ✅ |
| Development workflow | UI verified in a running browser (quickstart scenarios). Branch named by the git extension. No dead code. | ✅ |

The constitution lists Bun, but the repository uses npm (`CLAUDE.md`). This mismatch already existed and does not affect this feature.

**Post-design re-check (after Phase 1)**: still passing. The data model adds only columns, the contracts only add optional fields to existing endpoints, and the UI reuses existing primitives.

## Project Structure

### Documentation (this feature)

```text
specs/082-lesson-text-translations/
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1–R11
├── data-model.md        # Phase 1: columns, translation shape, validation, visitor state
├── quickstart.md        # Phase 1: validation scenarios
├── contracts/api.md     # Phase 1: request/response changes, UI contract
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
back-end/src/main/resources/db/migration/
└── V61__lesson_text_translations.sql           # NEW: 4 nullable JSONB columns

back-end/src/main/java/com/kuky/backend/lessons/
├── dto/
│   ├── LessonPageRequest.java                  # + translations (optional JsonNode)
│   ├── LessonPageAdminResponse.java            # + translations (draft)
│   ├── LessonPageResponse.java                 # + translations (published, NON_EMPTY)
│   ├── PageBlockAdminResponse.java             # + translations (full)
│   ├── PageBlockResponse.java                  # + translations (publicTranslations / admin in preview)
│   ├── CheckAnswerResponse.java                # + explanationTranslations (only with explanation)
│   └── RevealAnswerResponse.java               # + explanationTranslations
├── model/
│   ├── LessonPage.java                         # + translations, publishedTranslations
│   └── PageBlock.java                          # + translations; publicTranslations()
├── repository/
│   ├── LessonPageRepository.java               # map/update columns; publish/discard copy them
│   └── PageBlockRepository.java                # BLOCK_COLUMNS + translations; insert/update set it
└── service/
    ├── Translations.java                       # NEW (pure): of(), normalize(owner, raw, original), accepts(type)
    ├── LessonPageService.java                  # normalize page translations on update; view adds them
    ├── PageBlockService.java                   # normalize on create/update; check/reveal add explanationTranslations
    └── PublicPageAssembler.java                # translations (public vs admin) on every block

back-end/src/test/java/com/kuky/backend/lessons/
├── TranslationsTest.java                       # NEW
├── PageBlockPublicTranslationsTest.java        # NEW
└── LessonTextTranslationsIntegrationTest.java  # NEW

front-end/src/
├── assets/                                     # (no files: flags are inline SVG components)
├── lib/
│   ├── translations.ts                         # NEW: types, TRANSLATION_LANGUAGES, limits, pick, pageLanguages, has/clean helpers
│   ├── lessons.ts / lessonPages.ts / pageBlocks.ts  # + translations on page/block/check/reveal types
├── components/lessons/
│   ├── LessonLanguageContext.tsx               # NEW: provider + useLessonLanguage (selected, effective, offered)
│   ├── LanguageSwitch.tsx                      # NEW: DropdownMenu with flags + native names
│   ├── LanguageFlag.tsx                        # NEW: ES / RO / GB inline SVGs (aria-hidden)
│   ├── RichTextDocument.tsx                    # (unchanged renderer; TEXT view passes the picked doc + lang)
│   ├── BlockRenderer.tsx                       # TEXT block uses picked doc
│   ├── FlipCardBlockView.tsx                   # label / back text picked
│   ├── ActivityBlockView.tsx, FillAnswerBlockView.tsx, MultiBlankBlockView.tsx,
│   │   MatchingBlockView.tsx, LinkedDragDropBlockView.tsx  # prompt + explanation picked
│   └── *Context.tsx (Activity/FillAnswer/MultiBlank/Matching/LinkedDragDrop)  # keep explanationTranslations from check/reveal
├── components/admin/lessons/
│   ├── TranslationFields.tsx                   # NEW: Collapsible + Rumano/Inglés tabs, plain or rich
│   ├── RichTextField.tsx                       # NEW: Tiptap field shared with TextBlockEditor
│   ├── TranslationBadge.tsx                    # NEW: "RO · EN" on block cards
│   ├── PageDetailsForm.tsx, TextBlockEditor.tsx, FlipCardBlockEditor.tsx,
│   │   ActivityDetailsEditor.tsx, FillAnswerEditor.tsx, MultiBlankEditor.tsx,
│   │   MatchingEditor.tsx, LinkedDragDropEditor.tsx  # + TranslationFields, empty-original warning
│   └── PageContentEditor.tsx                   # save* handlers send translations; cards show TranslationBadge
├── routes/
│   ├── lecciones.$lessonId.tsx                 # LessonLanguageProvider key=lessonId; LanguageSwitch in title line; picked title/subtitle
│   └── panel_.vista-previa.$pageId.tsx         # provider + switch for the draft
└── i18n/locales/{es,ro,en}.ts                  # switch labels, editor labels, warnings
```

**Structure Decision**: This is the existing web-application layout (`back-end/` Spring Boot, `front-end/` TanStack Start). All new back-end code lives in the existing `lessons` package. All new front-end code lives in `lib/`, `components/lessons/` and `components/admin/lessons/`.

## Complexity Tracking

No constitution violations to justify.
