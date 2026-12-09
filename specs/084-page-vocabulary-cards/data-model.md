# Data Model: Page Vocabulary Cards

## Migration `V62__page_vocabulary.sql`

```text
ALTER TABLE lesson_pages
    DROP COLUMN translations,
    DROP COLUMN published_translations,
    ADD COLUMN vocabulary           JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN published_vocabulary JSONB NOT NULL DEFAULT '[]';
ALTER TABLE lesson_page_blocks           DROP COLUMN translations;
ALTER TABLE lesson_page_published_blocks DROP COLUMN translations;
```

- Spec-082 translation data is discarded permanently (FR-018). Flyway never edits V61; V62 undoes it.
- Every existing page starts with an empty draft and an empty published list. Its status does not change.
- There is no new table, FK or index. The page's own `ON DELETE CASCADE` chain covers deletion (FR-007).

## Entity: Vocabulary word (element of the JSONB arrays)

| Field | Type | Rules |
|-------|------|-------|
| `id` | string (UUID) | Assigned by the server when absent or invalid; stable across saves (R3) |
| `es` | string | Required; trimmed, whitespace collapsed, control chars removed; 1–60 chars; unique in the list by `vocabularyKey` (lower-case, `Locale.ROOT`, accents count) |
| `ro` | string | Optional (`""` = none); same cleaning; 0–60 chars |
| `en` | string | Optional (`""` = none); same cleaning; 0–60 chars |

- **List rules**: 0–20 words, in array order (position = index), and at least one of `ro`/`en` non-empty per word.
- **Stored example**: `[{"id":"6f1…","es":"el pasillo","ro":"hol","en":"hallway"},{"id":"a02…","es":"la cocina","ro":"bucătărie","en":""}]`
- **Mirrored limits** (keep identical): back end `Vocabulary.MAX_WORDS = 20`, `Vocabulary.MAX_TEXT = 60`; front end `VOCABULARY_MAX_WORDS`, `VOCABULARY_TEXT_MAX` in `lib/vocabulary.ts`.

## `lesson_pages` columns involved

| Column | Draft/published | Written by |
|--------|-----------------|------------|
| `vocabulary` | draft | `updateVocabulary` (new); `restoreText` (discard: `vocabulary = published_vocabulary`) |
| `published_vocabulary` | published | `publishText` (publish: `published_vocabulary = vocabulary`) |
| `has_unpublished_changes` | state | `markDraftChanged` when the normalized list differs from the stored draft (R5) |

## State transitions (existing draft/publish, now including vocabulary)

```text
DRAFT (never published) --Publicar--> PUBLISHED
PUBLISHED --edit vocabulary (changed)--> CHANGED
CHANGED --Publicar--> PUBLISHED          (published_vocabulary := vocabulary)
CHANGED --Descartar cambios--> PUBLISHED (vocabulary := published_vocabulary)
```

## Client-only state (never stored)

| State | Owner | Lifetime |
|-------|-------|----------|
| Vocabulario open/closed | `VocabularySection` | page visit (`key={page.id}` subtree) |
| Card turned (per word × language) | `VocabularyFlagCard` | page visit |
| Row draft/dirty/error | `VocabularyRowEditor` | until saved, cancelled or the builder is left |

## Removed (spec 082)

- **Columns**: `lesson_pages.translations`, `lesson_pages.published_translations`, `lesson_page_blocks.translations`, `lesson_page_published_blocks.translations`.
- **Response fields**: `translations` (pages, blocks, preview, admin) and `explanationTranslations` (check/reveal).
