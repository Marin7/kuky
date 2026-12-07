# Data Model: Optional Translations of Lesson Page Texts

**Feature**: `082-lesson-text-translations` | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

## Schema changes (`V61__lesson_text_translations.sql`)

| Table | Column | Type | Notes |
|---|---|---|---|
| `lesson_pages` | `translations` | `JSONB NULL` | Draft translations of `title` / `description` |
| `lesson_pages` | `published_translations` | `JSONB NULL` | Published copy, set by publish, restored by discard |
| `lesson_page_blocks` | `translations` | `JSONB NULL` | Draft block translations |
| `lesson_page_published_blocks` | `translations` | `JSONB NULL` | Published copy; part of `BLOCK_COLUMNS`, so publish/discard copy it |

- **Defaults**: no default, no backfill, no CHECK. `NULL` means "no translation".
- **Validity**: enforced by `Translations.normalize` before every write, the same way `content` is protected by its normalizers.
- **Deletion**: the columns are part of their row, so deleting a page or block (including cascades) removes its translations.

## Translation value (shared shape)

```json
{
  "ro": { "<field>": "<value>", "...": "..." },
  "en": { "<field>": "<value>" }
}
```

- **Languages**: `ro` and `en` only (`Translations.LANGUAGES`, mirrored by `TRANSLATION_LANGUAGES` in `lib/translations.ts`). Spanish is the original and never appears here.
- **Stored only when non-empty**: a language with no field is omitted, and a value with no language is stored as SQL `NULL`.

### Fields per owner

| Owner | Field | Kind | Max (= original's) | Original it translates |
|---|---|---|---|---|
| Page | `title` | plain | 100 | `lesson_pages.title` (required) |
| Page | `description` | plain | 300 | `lesson_pages.description` (optional) |
| `TEXT` block | `doc` | rich text (ProseMirror-style doc) | 1–10,000 visible chars | the block's `content` doc |
| `ACTIVITY`, `FILL_ANSWER`, `MULTI_BLANK`, `MATCHING`, `DRAG_DROP_LINKED` | `prompt` | plain | 300 | `content.prompt` (optional) |
| (same five) | `explanation` | plain | 300 | `content.explanation` (optional) — **secret** |
| `FLIP_CARD` | `label` | plain | 60 | `content.front.label` (optional) |
| `FLIP_CARD` | `text` | plain | 120 | `content.back.text` (only when `back.kind = TEXT`) |

No other block type has translatable fields: `IMAGE`, `BUTTON`, `TEXT_INPUT` and `GROUP` ignore a `translations` key and store `NULL`.

### Validation rules (`Translations.normalize(owner, raw, original)`, pure)

1. A non-object `raw`, or `null`, means no translations (`NULL`).
2. Languages other than `ro`/`en` and fields not listed for the owner are dropped.
3. **Plain fields**:
   - Must be strings; a non-string → 422.
   - Trimmed, with control characters removed.
   - Empty → dropped.
   - Longer than the max → 422 (Spanish message naming the field and language, e.g. "La traducción al rumano de la explicación no puede superar los 300 caracteres.").
4. **The `doc` field**: `RichTextDocument.normalize`. A document with no visible text is dropped. More than 10,000 visible characters → 422.
5. **Empty original**: a remaining value whose Spanish original is empty or absent → 422 "No se puede traducir un texto vacío." For example, a `text` translation on a picture-back card, or a `prompt` translation with an empty prompt.
6. **Result**: the normalized object, or `NULL` if nothing remains.

### Lifecycle

- **Saving the draft**: a draft value is written with the page update (page) or the block create/update (blocks). The request carries the complete set; an absent key clears it.
- **Publish / discard**:
  - Publish copies `translations → published_translations` (page) and the draft block rows (including `translations`) to the published table.
  - Discard copies them the other way.
  - Any translation change marks the page `has_unpublished_changes`.
- **Editing the Spanish original**: does not touch translations (spec clarification). If the original becomes empty, the editor drops that text's translations before sending (with a warning); otherwise the server refuses (rule 5).

## Read models

### Public (`GET /api/v1/lessons/{id}`, published data)

| Owner | Translations included |
|---|---|
| Page | `published_translations` (`title`, `description`) |
| TEXT, FLIP_CARD | all fields |
| The five activity kinds | **`prompt` only** — `explanation` stripped (`PageBlock.publicTranslations()`) |

Blocks hidden from visitors (non-playable activities, incomplete flip cards) are not in the response at all, so their translations are not either.

### Check / reveal (public)

`explanationTranslations` (`{ro?, en?}` → string) is present **only** when `explanation` is present: a correct check, or a reveal (fill-in, matching).

### Admin and preview

- **Admin** responses carry the full draft translations.
- **Preview** (`GET /admin/lesson-pages/{id}/preview`) carries the full draft translations, so local checks can show translated explanations.

## Visitor state (front end only, never stored)

| State | Where | Lifetime |
|---|---|---|
| `selected: "es" \| "ro" \| "en"` | `LessonLanguageProvider` (`useState`), rendered by `/lecciones/$lessonId` with `key={lessonId}` | The lesson visit: kept across `?pagina=` changes; reset to `es` on another lesson or a reload |
| `offered: Set<"ro" \| "en">` | Derived per shown page by `pageLanguages(page)` | Recomputed per page |
| `effective` | `offered.has(selected) ? selected : "es"` | Derived |
| Explanation translations | Kept with each activity's check/reveal result in its existing context | The page visit, like today's explanation |
