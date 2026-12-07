# Research: Optional Translations of Lesson Page Texts

**Feature**: `082-lesson-text-translations` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

There were no open questions in the Technical Context: the spec's clarifications settled every product question. The entries below record the design decisions taken while reading the existing code (spec 079 draft/publish, spec 080 flip cards, spec 081 audio).

---

## R1 — Where block translations are stored

- **Decision**: A new nullable `translations JSONB` column on **both** `lesson_page_blocks` and `lesson_page_published_blocks`, added to `PageBlockRepository.BLOCK_COLUMNS`. Publish and discard then copy it with no extra code. The block's `content` JSONB is not touched.
- **Rationale**:
  - A TEXT block's `content` *is* the rich-text document root, and every per-type normalizer (`RichTextDocument`, `ActivityContent`, `FlipCardContent`, …) rebuilds content from a whitelist. Putting translations inside `content` would mean changing all seven normalizers and the doc root shape.
  - A separate column keeps `publicContent()` (the answer-secrecy choke point) unchanged. The secrecy rule for translations then lives in one new accessor (R4).
  - This is the same split spec 080 (`front_image_id`) and spec 081 (`audio_id`) made: the value travels in the request content and is stored in a column.
- **Alternatives considered**:
  - A `translations` key inside `content`: rejected because it touches every normalizer, and an ACTIVITY's `publicContent()` would need extra stripping.
  - A separate `lesson_page_block_translations(block_id, lang, field, value)` table: rejected because it needs its own copy logic for publish/discard, joins on every read and FK handling. That is too much for at most a few hundred short texts (constitution I).

## R2 — Where page title/subtitle translations are stored

- **Decision**: Two nullable JSONB columns on `lesson_pages`:
  - `translations` (the draft, next to `title`/`description`)
  - `published_translations` (next to `published_title`/`published_description`)
- **Changes to existing code**: `LessonPageRepository`'s publish and discard `UPDATE`s copy the column along with the title and description. A page update that changes translations marks the draft changed, exactly like a title edit.
- **Rationale**: This mirrors the existing draft/published column pairs of spec 079.
- **Alternatives considered**: Storing the page texts as a pseudo-block was rejected as artificial.

## R3 — Translation JSON shape and validation

- **Decision**: One shape everywhere: `{ "ro": { <field>: <value>, … }, "en": { … } }`. Only `ro` and `en` are accepted.
- **Fields per owner**:

  | Owner | Fields |
  |---|---|
  | Page | `title`, `description` (plain) |
  | TEXT | `doc` (rich-text document) |
  | ACTIVITY, FILL_ANSWER, MULTI_BLANK, MATCHING, DRAG_DROP_LINKED | `prompt`, `explanation` (plain) |
  | FLIP_CARD | `label` (front label), `text` (back text) (plain) |

  No other type accepts translations; the key is ignored for them, like `audioId` for non-audio types.
- **Normalization**: A pure `Translations.normalize(owner, raw, original)` (unit-tested in `TranslationsTest`) rebuilds the value from a whitelist:
  - Unknown languages and fields are dropped.
  - Plain fields are trimmed, control characters are removed, and the **same max length as the original** applies (title 100, description 300, prompt 300, explanation 300, label 60, back text 120). Over the limit → 422.
  - The rich-text `doc` goes through `RichTextDocument.normalize`, with the same 1–10,000 visible-character rule. An empty document counts as absent.
  - Whitespace-only and empty values are dropped. A language left with no field is dropped. If nothing is left, the stored value is SQL `NULL`.
  - A non-empty translation for an **empty or absent Spanish original** → 422 "No se puede traducir un texto vacío" (FR-003).
    - A flip card whose back is a picture has no back text, so a `text` translation is refused.
    - A theory page is not special: its page title is still a translatable text, even though visitors do not see it.
- **Rationale**: One shape and one normalizer keep the front end and back end symmetrical. Reusing `RichTextDocument.normalize` keeps "safe by construction" for translated rich text, so no new XSS surface is added.
- **Mirrors**: `TRANSLATION_LANGUAGES` and the per-field limits in `front-end/src/lib/translations.ts` mirror the Java constants. Keep them identical, as with the other `*_MAX_LENGTH` mirrors.

## R4 — How translations travel and stay secret

- **Requests**:
  - **Blocks**: `content.translations` in the existing `POST /admin/lesson-pages/{id}/blocks` and `PUT /admin/lesson-page-blocks/{id}`, read by `Translations.of(content)`, the same pattern as `BlockAudio.idOf`. The normalizers already drop unknown keys, so it never lands in `content`. An update **without** the key clears the translations; this matches audio, because the editors always send the full block.
  - **Page**: an optional `translations` field on `LessonPageRequest` (`PUT /admin/lesson-pages/{id}`); absent clears it.
- **Responses**:
  - **Admin**: `PageBlockAdminResponse.translations` and `LessonPageAdminResponse.translations` are full.
  - **Public**: `PageBlockResponse.translations` comes from a new `PageBlock.publicTranslations()`. TEXT and FLIP_CARD get everything. The five activity kinds get **`prompt` only**: explanation translations are dropped exactly like the Spanish explanation in `publicContent()`. The field is omitted when empty (`@JsonInclude(NON_EMPTY)`). The public `LessonPageResponse` gets `translations` from `published_translations`.
  - **Preview** (`PublicPageAssembler.blocksByPage(…, true)`): uses the admin translations, so draft explanations are checked locally.
- **Check/reveal**: `CheckAnswerResponse` and `RevealAnswerResponse` gain `explanationTranslations` (`{ro?, en?}`, omitted when empty). It is set **only where `explanation` is set today**: a correct check or a reveal (FR-008, SC-005). The client keeps both and picks one by the selected language, so switching language after the explanation appears needs no new request (User Story 3, scenario 4).
- **Alternatives considered**: A `?lang=` parameter on check/reveal was rejected, because it would need a new request on every language switch and would add one more input to validate.

## R5 — Which languages a page offers

- **Decision**: A pure front-end `pageLanguages(page)` in `lib/translations.ts` returns the set of `ro`/`en` that have at least one non-empty value among the **visible** texts:
  - the page title (not on theory lessons, where it is not shown) and the subtitle
  - TEXT and FLIP_CARD blocks at the top level and inside groups
  - activity prompts
- **Why it counts only what visitors get**: the public lesson JSON already leaves out hidden blocks (non-playable activities, incomplete cards, blocks missing from the published version), and explanation translations are not in it. So "visible" (FR-005 and the "hidden blocks" edge case) needs no extra filtering.
- **The switch**: it is shown when the set is non-empty and offers `es` plus the set.

## R6 — How long the language choice lasts (lesson visit)

- **Decision**: A `LessonLanguageProvider` (`components/lessons/LessonLanguageContext.tsx`) holds the selected language in `useState`. It is rendered by the `/lecciones/$lessonId` route around the page content, **keyed by `lessonId`**.
- **What follows from that**:
  - **Within the lesson**: changing `?pagina=` re-renders without remounting, so the choice carries over.
  - **New lesson**: navigating to another lesson (including Continuar → `nextLessonId`) changes the key, so the choice resets to `es`.
  - **Reload**: resets too, because nothing is persisted (FR-010).
- **Effective language**: `effective = offered.has(selected) ? selected : "es"`. The remembered choice survives pages that do not offer it (edge cases "Next page has no translation" and "Page without any translation in the middle").
- **Placement**: the provider sits **outside** the per-page `PageAudioProvider` and `PageCompletionProvider` keys, so switching language never remounts page state (FR-007, SC-003). Text is picked at render time, and no block view is keyed by language.
- **Preview**: `/panel/vista-previa/$pageId` wraps its single page in its own provider.

## R7 — The flag drop-down

- **Decision**: A `LanguageSwitch` built on Shadcn `DropdownMenu`, with a `DropdownMenuRadioGroup` for the options.
  - **Trigger**: a compact icon button showing the selected language's flag. Its `aria-label` is "Idioma del texto: Español" (i18n), so the button is announced with its value.
  - **Items**: flag + native name (Español, Română, English). Radio semantics give keyboard support and announce the checked state (FR-013).
  - **Placement**: in the lesson title line, before `AudioMuteToggle` and the close X.
- **Flags are three tiny inline SVG components** (`components/lessons/LanguageFlag.tsx`), not emoji: Spain (red-yellow-red stripes, no coat of arms), Romania (vertical blue-yellow-red) and the United Kingdom (simplified Union Jack).
  - Windows browsers render flag emoji as two letters. Paula's students largely use Windows, and the user explicitly asked for flags.
  - The SVGs are decorative (`aria-hidden`). The names carry the meaning, so the flag is never the only cue (FR-005a).
- **Alternatives considered**:
  - Emoji flags: rejected because they do not render on Windows.
  - A flag icon package: rejected because it is a new dependency for three icons.
  - Shadcn `Select`: rejected because its trigger shows the text value and is wider, which does not fit next to the X on phones.

## R8 — Rendering translated text

- **Decision**: Pure `pick(translations, lang, field, original)` returns the translation when `lang !== "es"` and that language has a non-empty value; otherwise it returns the original. Each view renders through it:
  - page title and subtitle in the route
  - `TextBlockView` / `RichTextDocument` for `doc`
  - `FlipCardBlockView` (label and back text)
  - the prompt in each activity view, and the explanation from the stored check/reveal result
- **Language marking**: when a translation is shown, its element gets `lang="ro"` or `lang="en"` for assistive technologies (FR-013). The document stays `lang="es"`. Rich text is still rendered through React elements, with no `dangerouslySetInnerHTML`.
- **Independence from the site UI language**: the site interface has its own `es`/`ro`/`en` i18n locale, which stays independent (spec assumption). The lesson-text language is a separate state, and Continuar, Comprobar and the other interface labels keep following the UI locale.

## R9 — Teacher editing UI

- **Decision**: A reusable `TranslationFields` component (`components/admin/lessons/TranslationFields.tsx`): Shadcn `Collapsible` → `Tabs` (Rumano / Inglés).
  - **Two variants**: plain (`Input`/`Textarea` with the field's `maxLength` and a counter) and rich (a second Tiptap instance with the same extensions and toolbar as `TextBlockEditor`, through a small shared `RichTextField`).
  - **Collapsed state**: collapsed by default when empty. While collapsed, the header shows "RO · EN" for the filled languages.
  - **Empty original**: the section is disabled with a hint while the Spanish original is empty.
- **Used in**:
  - `PageDetailsForm` (title and subtitle)
  - `TextBlockEditor`
  - `ActivityDetailsEditor`, `FillAnswerEditor`, `MultiBlankEditor`, `MatchingEditor`, `LinkedDragDropEditor` (instruction and explanation)
  - `FlipCardBlockEditor` (label, and back text when the back is text)
- **Emptying the original**: if saving would empty an original that still has translations, the editor shows an inline warning ("Se eliminarán las traducciones de este texto") and drops them from the request on confirm. The server would refuse them anyway (R3).
- **Block cards**: a small `TranslationBadge` ("RO · EN") on the block cards (FR-014).
- **Re-sending translations**: block content is only ever `PUT` from `PageContentEditor`'s per-type `save*` handlers (the TEXT `save(doc)`, `saveFlipCard`, `saveActivityDetails`, `saveFillAnswer`, `saveMultiBlank`, `saveMatching`, `saveLinkedDragDrop`). Each translatable editor's `onSave` value gains `translations`, and its handler sends it inside the content, the way `audioId` already travels. For TEXT this means the request content is the doc plus a `translations` root key; `RichTextDocument.normalize` drops unknown root keys.
  - Layout moves use the separate layout endpoint and never send content, so they cannot wipe translations.
  - Server-side cleanups that rewrite an activity's `content` (unlinking a deleted block via `*.without`) update only the `content` column, so they leave `translations` alone. Keep it that way: no repository content update may touch the column.

## R10 — Draft/publish, preview, progress

- **Draft/publish**:
  - Block translation edits go through `PageBlockService.lockForEdit`, so `markDraftChanged` is called with no new code.
  - Page translation edits go through the existing page update, which already marks the draft changed.
  - Publish and discard copy both block and page translations (R1, R2).
- **Unchanged**: `nextLessonId`, progress, Continuar gating and audio code are not touched (FR-011).

## R11 — Migration

- **Decision**: `V61__lesson_text_translations.sql` adds:
  - `lesson_page_blocks.translations JSONB`
  - `lesson_page_published_blocks.translations JSONB`
  - `lesson_pages.translations JSONB`
  - `lesson_pages.published_translations JSONB`

  All are nullable with no default. No backfill and no CHECK: validity is enforced by `Translations.normalize`, like `content`.
