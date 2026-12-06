# Research: Draft and Publish for Lesson Pages (079)

All Technical Context items were known from the codebase; no NEEDS CLARIFICATION remained after `/speckit-clarify`. The decisions below settle the design questions the spec leaves to planning.

## R1 — Where the two versions live

**Decision**: The existing tables become the **draft**: `lesson_pages.title/description` and `lesson_page_blocks` (all rows) are what the builder edits, exactly as today. The **published version** is a copy:
- `lesson_pages` gains `published_title`, `published_description`, `published_at` (NULL = never published) and `has_unpublished_changes`.
- A new mirror table `lesson_page_published_blocks` holds the published blocks, with the **same columns and the same block ids** as `lesson_page_blocks`.

**Rationale**:
- Every builder endpoint, validator, limit, lock, link rule and cleanup path (`PageBlockService`, ~740 lines, plus five `*Content` helpers) keeps working unchanged against the draft. Nothing is duplicated.
- Keeping block ids lets activity content (`answerIds`, `inputId`, `itemIds`, `targets`, `blanks`, `leftIds`/`rightIds`/`pairs`) stay valid in the copy with no id remapping. Ids can't collide: a block id lives at most once in each table.
- The public view, `check` and `reveal` already work on `PageBlock` rows. Because the published table has the same shape, they only need to read from a different table, and the same `BLOCK_MAPPER` and assembly code are reused.
- A real table (not a JSON snapshot) keeps `image_id` as an **FK `ON DELETE RESTRICT`**, so a library image used only by the published version still can't be deleted (FR-019), guaranteed by the database.

**Alternatives considered**:
- *A `version` column (DRAFT/PUBLISHED) in `lesson_page_blocks`*: the id would no longer be the PK, and the self-FK `parent_block_id`, every position query and every mutation would need a version filter. Too invasive.
- *A JSONB snapshot on `lesson_pages`*: `check`/`reveal` would need to find a block id inside JSON across pages, image usage would need a JSON scan instead of an FK, and the public assembler would need a second deserialisation path.
- *Copy with new ids*: needs id remapping in five content formats. Error-prone.

## R2 — Publish and discard are table copies under the page lock

**Decision**:
- `publish(pageId)`: lock the page row (`LessonPageRepository.lockPage`, the same lock every block mutation takes), `DELETE FROM lesson_page_published_blocks WHERE lesson_page_id = :p`, then one `INSERT … SELECT` of all the page's draft rows. Copy title/description into `published_*`, set `published_at = now()` and `has_unpublished_changes = false`.
- `discard(pageId)`: the reverse copy (delete the draft rows, insert-select from published, restore title/description, clear the flag). Refused with `409 LESSON_PAGE_NOT_PUBLISHED` when `published_at IS NULL`.
- Both run in one transaction, so a failure leaves both versions untouched (FR-009). Readers on other connections see the old or the new rows, never a mix (Postgres MVCC).

**Rationale**: The self-FK `parent_block_id` is satisfied inside a single `INSERT … SELECT` because non-deferred FK checks run at the end of the statement. The page lock serialises publish/discard against concurrent builder saves (the two-tab edge case): what is published is exactly the latest committed draft.

**Alternatives considered**: Diff-based upsert (only changed rows). More code, and no benefit at ≤100 blocks per page.

## R3 — How the page state is tracked

**Decision**: A boolean `lesson_pages.has_unpublished_changes`. The state is derived:
- `published_at IS NULL` → `DRAFT` (Borrador)
- otherwise `has_unpublished_changes` → `CHANGED` (Cambios sin publicar)
- otherwise → `PUBLISHED` (Publicada)

Every draft mutation sets the flag through one helper (`LessonPageRepository.markDraftChanged`), called from:
- the page-text update (`LessonPageService.update`)
- every block mutation in `PageBlockService`: `create`, `update`, `delete`, `applyLayout`, `ungroup`, and any other method that takes `pages.lockPage`

Publish and discard clear it.

**Rationale**: Comparing draft and published content on every list read (up to 50 pages × 100 blocks, in the Páginas dialog) would cost far more and need a canonical comparison of JSONB. A flag is O(1) and is set inside the same transaction as the edit, so it rolls back with a failed edit.

**Trade-off (accepted)**: An edit that is later undone by hand (e.g. type a word, delete it, save) leaves the page in `CHANGED` although the content is identical. The teacher can publish (no visible change) or discard. The spec's "identical" is read as "nothing saved since the last publish/discard".

## R4 — Public reads switch to the published version

**Decision**: Every non-teacher read filters on published pages and reads published content:

| Place | Change |
|-------|--------|
| `LessonPageService.getLessonView` | pages `WHERE published_at IS NOT NULL`, `published_title`/`published_description`, blocks from `lesson_page_published_blocks` |
| `PageBlockService.check` / `reveal` | activity and its page's blocks from the published table (`findById`/`findByPage` take a `BlockSet`) |
| `LessonRepository.findNextNonEmptyLessonId` | `EXISTS` a **published** page |
| `ProgressRepository.countByUnit` / `countByLesson` / `completedPageIds` | join only pages with `published_at IS NOT NULL` (the condition goes in the `LEFT JOIN … ON`, so empty units/lessons still list with total 0) |
| `ProgressService.markCompleted` | 404 `LESSON_PAGE_NOT_FOUND` for a never-published page (FR-007) |

`PageBlockRepository`'s read methods take a `BlockSet` enum (`DRAFT` → `lesson_page_blocks`, `PUBLISHED` → `lesson_page_published_blocks`), and the table name comes only from that enum, never from input. Writes stay draft-only.

**Rationale**: One choke point per read path. The public-content rule (`PageBlock.publicContent()`) is unchanged and now applied to published rows, so draft answer keys can't leak (FR-006): nothing public reads the draft table any more.

## R5 — Library image usage

**Decision**:
- `LessonImageRepository.usage_count` counts **distinct block ids** across both tables, so a block present in both counts once.
- `findUsages` unions both tables, giving distinct "lesson › page" places.
- The delete guard stays `usage_count > 0`, backed by the RESTRICT FKs on both tables.
- Replacing an image file is unchanged (bumps `version`, which both tables read through the `lesson_images` join).

## R6 — Draft preview ("Vista previa")

**Decision**:
- **Endpoint**: a new teacher-only endpoint `GET /api/v1/admin/lesson-pages/{id}/preview` returns the draft page in the **public page shape** (`LessonPageResponse`: title, description, top-level blocks with `row`, `children`, `activityId`, `activityRole`, non-playable activities left out). Blocks carry **admin content** (with answer keys), so the existing views check locally.
- **Shared assembly**: the tagging/hiding code in `getLessonView` moves to one package-private assembler (`PublicPageAssembler`) used by both the public view (published rows, `publicContent()`) and the preview (draft rows, `viewContent()` plus the derived `targetIds`/`blankIds`/`leftIds`/`rightIds` the public view adds — `LinkedDragDropBlockView` reads only `targetIds`). The two can't drift.
- **Front-end route**: `/panel/vista-previa/$pageId` (file `panel_.vista-previa.$pageId.tsx`; a flat route avoids nesting under the builder route). It shows a "Vista previa del borrador" banner, the title and description, and `<BlockRenderer blocks localChecks />`.
- **No progress recorded**: there is no `ContinueBar` and nothing is sent to `/me/progress` (FR-020).
- **Local checks**: `fillAnswerActions`, `multiBlankCheck` and `matchingActions` already switch to local checking when the content carries the key. `ActivityProvider` takes a `check` prop, and linked drag-and-drop registers its check from the block view. A new `localChecks` prop on `BlockRenderer` passes the local comparators the builder previews already use.

**Alternatives considered**: Reusing `/lecciones/{id}` with a `?borrador` flag. That would mix teacher-only data into a public route and its SSR loader.

## R7 — Visitors with a stale page open

**Decision**:
- **Server**: after a publish, a removed activity answers `404 LESSON_PAGE_BLOCK_NOT_FOUND`, as today.
- **Front-end**: the activity contexts map a 404 from `check`/`reveal` to the message "Esta actividad ha cambiado. Recarga la página." (new i18n key in `es`/`en`/`ro`) instead of the generic failure.
- An answer with a now-invalid `buttonId` or the wrong number of placements gives a 422, which keeps the existing generic error.

No push or refresh mechanism (spec Assumptions).

## R8 — Migration of existing data (FR-016)

**Decision**: `V58__page_draft_publish.sql`:
1. Adds the four columns: `has_unpublished_changes` `NOT NULL DEFAULT false`; `published_title`/`published_description` nullable.
2. Backfills every existing page: `published_title = title`, `published_description = description`, `published_at = now()`.
3. Creates `lesson_page_published_blocks`.
4. `INSERT … SELECT`s every existing block into it.

On release day every page is `PUBLISHED` with identical versions. The published table has no `type` CHECK: its rows only ever come from validated draft rows, and leaving it out avoids widening a second CHECK list every time a block type is added. Structural constraints (PK, FKs, `parent_block_id` self-FK with cascade) are kept.

## R9 — Front-end guard for unsaved edits (FR-010)

**Decision**:
- **Publicar is disabled** while a block editor reports unsaved changes (the existing `dirty` tracking in `PageContentEditor`), while the page-details form is dirty, or while a layout save is in flight. A tooltip explains why: "Guarda o descarta los cambios abiertos antes de publicar."
- **Publicar is also disabled** in state `PUBLISHED`.
- **Descartar cambios** shows only in `CHANGED`, behind an `AlertDialog`. After a discard the builder reloads blocks and page details.
- **Status updates**: after each successful save the local status moves `PUBLISHED → CHANGED` (`DRAFT` stays `DRAFT`). Publish and discard responses carry the new status.
