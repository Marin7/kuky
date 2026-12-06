---

description: "Task list for 079 — Draft and Publish for Lesson Pages"
---

# Tasks: Draft and Publish for Lesson Pages

**Input**: Design documents from `/specs/079-page-draft-publish/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/api.md, quickstart.md

**Tests**: Integration tests are included. The project covers every lesson feature with Spring integration tests (CI only; skipped locally), and plan.md lists them. Front-end changes are verified in the browser (constitution).

**Organization**: Tasks are grouped by user story so each can be implemented and tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 = edit a live page privately + publish, US2 = new pages hidden until published, US3 = status labels, US4 = discard changes, US5 = Vista previa (FR-020, added by clarification; attached to Story 1's scenario 6)
- Paths are relative to the repository root.

Abbreviations used below:
- `BE` = `back-end/src/main/java/com/kuky/backend`
- `BT` = `back-end/src/test/java/com/kuky/backend`
- `FE` = `front-end/src`

---

## Phase 1: Setup

**Purpose**: Schema and shared types. There's no new project or dependency.

- [X] T001 Create `back-end/src/main/resources/db/migration/V58__page_draft_publish.sql` per data-model.md:
  - **Columns on `lesson_pages`**: `published_title varchar(100) NULL`, `published_description varchar(300) NULL`, `published_at timestamptz NULL`, `has_unpublished_changes boolean NOT NULL DEFAULT false`, plus `CHECK (published_at IS NULL OR published_title IS NOT NULL)`.
  - **Backfill**: every existing row gets `published_title = title`, `published_description = description`, `published_at = now()`.
  - **New table `lesson_page_published_blocks`**: same columns as `lesson_page_blocks` (id uuid PK without a default, lesson_page_id FK `lesson_pages` ON DELETE CASCADE, parent_block_id self-FK ON DELETE CASCADE, type varchar NOT NULL, content jsonb NOT NULL, image_id FK `lesson_images` ON DELETE RESTRICT, display_order int, row_index int, created_at, updated_at). No type CHECK (research R8).
  - **Indexes**: on lesson_page_id, parent_block_id and image_id.
  - **Copy**: `INSERT INTO lesson_page_published_blocks (<cols>) SELECT <cols> FROM lesson_page_blocks`.
  - First check the exact column types of `lesson_page_blocks` in V39/V40/V44 so they match.
- [X] T002 [P] Create `BE/lessons/model/LessonPageStatus.java` (enum `DRAFT`, `PUBLISHED`, `CHANGED`).
- [X] T003 [P] Create `BE/lessons/repository/BlockSet.java`: enum `DRAFT("lesson_page_blocks")`, `PUBLISHED("lesson_page_published_blocks")` with `table()`. Javadoc: the table name only ever comes from this enum, never from input.

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: Model and repository support every story needs, plus the pure refactor of the public view assembly. No behaviour change yet.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Extend `BE/lessons/model/LessonPage.java` with `String publishedTitle, String publishedDescription, Instant publishedAt, boolean hasUnpublishedChanges` and a `status()` method:
  - `publishedAt == null` → `DRAFT`
  - `hasUnpublishedChanges` → `CHANGED`
  - otherwise `PUBLISHED`

  Update the `MAPPER` in `BE/lessons/repository/LessonPageRepository.java` to read the new columns (`published_at` nullable, via `OffsetDateTime`), and fix every `new LessonPage(...)` call site (grep the back-end and tests).
- [X] T005 Make `BE/lessons/repository/PageBlockRepository.java` table-aware for reads:
  - `findByPage`, `findTopLevel`, `findChildren`, `findByLesson` and `findById` get an overload taking `BlockSet`, built from `set.table()`.
  - The existing no-arg versions delegate to `BlockSet.DRAFT`, so mutation code is unchanged.
  - `insert` re-reads with `findById(id)`, which stays on DRAFT.
  - Writes stay draft-only.
- [X] T006 Add copy methods to `BE/lessons/repository/PageBlockRepository.java`:
  - `copyDraftToPublished(UUID pageId)`: `DELETE FROM lesson_page_published_blocks WHERE lesson_page_id = :p`, then one `INSERT INTO lesson_page_published_blocks (id, lesson_page_id, parent_block_id, type, content, image_id, display_order, row_index, created_at, updated_at) SELECT … FROM lesson_page_blocks WHERE lesson_page_id = :p`.
  - `copyPublishedToDraft(UUID pageId)`: the reverse.
  - Comment that one `INSERT … SELECT` satisfies the parent self-FK (checked at statement end, research R2).
- [X] T007 Add to `BE/lessons/repository/LessonPageRepository.java`:
  - `markDraftChanged(UUID pageId)`: `UPDATE lesson_pages SET has_unpublished_changes = true WHERE id = :id`.
  - `findPublishedByLesson(UUID lessonId)`: `published_at IS NOT NULL`, ordered by `display_order`.
  - `publishText(UUID id)`: `published_title = title, published_description = description, published_at = now(), has_unpublished_changes = false`.
  - `restoreText(UUID id)`: `title = published_title, description = published_description, has_unpublished_changes = false, updated_at = now()`.
  - `isPublished(UUID id)`: true when `published_at` is not null.
- [X] T008 Pure refactor: move the tagging/hiding/assembly loop out of `LessonPageService.getLessonView` into a new package-private `BE/lessons/service/PublicPageAssembler.java`.
  - Signature: `static Map<UUID, List<PageBlockResponse>> blocksByPage(List<PageBlock> all, boolean adminContent)`.
  - Activity/role maps, hidden activities and the `linkedPublic` overrides go with it.
  - `adminContent == false` (public lesson): content is `linkedPublic.getOrDefault(id, b.publicContent())`, exactly as today.
  - `adminContent == true` (Vista previa, T042): content is `b.viewContent()` with the same derived fields merged in — `targetIds` (DRAG_DROP_LINKED), `blankIds` (MULTI_BLANK), `leftIds`/`rightIds` (MATCHING) — taken from each type's `publicView(...)` result. The answer keys stay (so the front-end checks locally) and the views get the same lists they read on the public page (e.g. `LinkedDragDropBlockView.tsx:29` reads only `content.targetIds`).
  - `getLessonView` calls it with `adminContent = false`. Output must be byte-for-byte unchanged (`LessonPageIntegrationTest` and the activity integration tests stay green).
- [X] T009 Extend `BE/lessons/dto/LessonPageAdminResponse.java` with `LessonPageStatus status, Instant publishedAt`, and fill them in `LessonPageService.toAdmin` from `p.status()` / `p.publishedAt()`.
- [X] T010 [P] Extend `FE/lib/lessonPages.ts`:
  - `export type LessonPageStatus = "DRAFT" | "PUBLISHED" | "CHANGED"`.
  - `AdminLessonPage` gains `status: LessonPageStatus; publishedAt: string | null`.
  - Add `publishLessonPage(id)`, `discardLessonPageChanges(id)` (POST) and `getLessonPagePreview(id)` (GET) with a `LessonPagePreview` type `{id, title, description, lessonId, lessonTitle, blocks: PageBlock[]}`, per contracts/api.md, using the existing `apiCall` helper.
- [X] T011 [P] Add i18n keys in `FE/i18n/locales/es.ts`, `en.ts` and `ro.ts`, under a new `pagePublish` section (mirror the `es` dictionary shape; `ro`/`en` must type-check against it):
  - `status.DRAFT` "Borrador", `status.PUBLISHED` "Publicada", `status.CHANGED` "Cambios sin publicar"
  - `publish` "Publicar", `publishing`, `published` (success toast), `publishError`
  - `publishBlocked` "Guarda o descarta los cambios abiertos antes de publicar."
  - `discard` "Descartar cambios", `discardTitle`, `discardBody` ("La página volverá a ser exactamente lo que ven los alumnos."), `discardConfirm`, `discardError`, `discardUnsaved` "También se perderán los cambios que no has guardado."
  - `preview` "Vista previa", `previewBanner` "Vista previa del borrador — así lo verán los alumnos al publicar. No se guarda ningún progreso.", `previewNotFound`
  - `activityChanged` "Esta actividad ha cambiado. Recarga la página."

**Checkpoint**: Back-end compiles and behaves exactly as before; front-end types compile.

---

## Phase 3: User Story 1 — Edit a live page without students seeing it, then publish (P1) 🎯 MVP

**Goal**: Builder saves change only the draft; visitors (lesson view, check/reveal) see only the published version; **Publicar** commits everything at once.

**Independent Test**: Quickstart scenarios 2, 3, 4 and 9.

### Tests for User Story 1

- [X] T012 [P] [US1] Create `BT/lessons/PageDraftPublishIntegrationTest.java`, following the setup and auth helpers of `BT/lessons/MatchingBlockIntegrationTest.java`. Cover:
  - (a) Editing a published page's title and a TEXT block leaves `GET /api/v1/lessons/{id}` unchanged and makes the admin status `CHANGED`.
  - (b) Changing an ACTIVITY's `correctButtonId` in the draft: the public `check` still accepts the old answer and rejects the new one.
  - (c) An activity created only in the draft → public `check` 404.
  - (d) `POST /admin/lesson-pages/{id}/publish` → 200, `status PUBLISHED`; the public view now shows the edits and `check` follows the new key.
  - (e) Publishing an unchanged page is idempotent (200, same content).
  - (f) Groups and rows survive publish (child `row`, `children`).
  - (g) A non-admin calling publish → 403.

### Implementation for User Story 1

- [X] T013 [US1] Mark draft changes in `BE/lessons/service/PageBlockService.java`:
  - Add a private `lockForEdit(UUID pageId)` that calls `pages.lockPage(pageId)` then `pages.markDraftChanged(pageId)`.
  - Use it in place of `pages.lockPage` in every mutation: `create`, `applyLayout`, and the `lockAndReload` helper used by `update`/`delete`/`ungroup`. Grep `lockPage` and check each remaining call is a mutation.
  - Don't touch the read-only `listAdmin`/`check`/`reveal`.
- [X] T014 [US1] In `BE/lessons/service/LessonPageService.java` `update(...)`, call `pages.markDraftChanged(id)` after `updateText`.
- [X] T015 [US1] Switch public reads in `BE/lessons/service/PageBlockService.java` to the published table:
  - `check` and `reveal` use `blocks.findById(id, BlockSet.PUBLISHED)`.
  - Every `blocks.findByPage(...)` inside `check`, `checkTyped`, `checkMultiBlank`, `checkMatching`, `checkLinkedPlacements` and `reveal` uses `BlockSet.PUBLISHED`.
- [X] T016 [US1] Switch `LessonPageService.getLessonView` in `BE/lessons/service/LessonPageService.java`:
  - Blocks from `blocks.findByLesson(lessonId, BlockSet.PUBLISHED)`.
  - Pages from `pages.findPublishedByLesson(lessonId)`.
  - Each `LessonPageResponse` uses `p.publishedTitle()` / `p.publishedDescription()`.
- [X] T017 [US1] Add `publish(UUID id)` to `BE/lessons/service/LessonPageService.java`: `lockAndReload(id)` (lesson lock), then `pages.lockPage(id)`, `blocks.copyDraftToPublished(id)`, `pages.publishText(id)`, and return `toAdmin` of the re-read page.
- [X] T018 [US1] Add `@PostMapping("/lesson-pages/{id}/publish")` to `BE/lessons/controller/LessonPageAdminController.java`, delegating to `publish`.
- [X] T016a [US1] Add a publish step to existing tests that read public content. Add a `publishPage(UUID pageId)` helper (POST `/api/v1/admin/lesson-pages/{id}/publish` as the teacher) to the shared test setup used by `BT/lessons/*IntegrationTest.java` and `BT/progress/ProgressIntegrationTest.java`. Call it wherever a test builds content through admin endpoints and then reads `GET /api/v1/lessons/{id}`, `POST …/check|reveal` or `/api/v1/me/progress/**`. Update assertions on admin page JSON for `status`/`publishedAt`. **Lands in the same change as T015–T018**, so CI never goes red between phases.
- [X] T019 [P] [US1] Create `FE/components/admin/lessons/PublishBar.tsx`, a named component. Props: `status`, `blocked` (boolean), `busy`, `onPublish`, and optional `onDiscard` / `previewHref` (filled in by US4/US5).
  - Renders the status label (plain text for now; replaced by `PageStatusBadge` in US3).
  - Renders a **Publicar** `Button`, disabled when `status === "PUBLISHED"`, `blocked` or `busy`. When `blocked`, a Shadcn `Tooltip` shows `pagePublish.publishBlocked`.
  - Shows the error text passed in.
- [X] T020 [US1] Add an `onSaved?: () => void` prop to `FE/components/admin/lessons/PageContentEditor.tsx`. Call it after every successful save: `save`, `saveButton`, `saveTextInput`, `saveActivityDetails`, `saveLinkedDragDrop`, `saveMatching`, `saveMultiBlank`, `saveFillAnswer`, `saveImage`, the layout save, block create, block delete and ungroup. Grep for each API call that mutates and add the call after it succeeds. Also expose whether a layout save is in flight through a new `onBusyChange?: (busy: boolean) => void` prop.
- [X] T021 [US1] Add an `onSaved` callback to `FE/components/admin/lessons/PageDetailsForm.tsx`, called after a successful page title/description save with the returned `AdminLessonPage`.
- [X] T022 [US1] Wire everything in `FE/routes/panel_.paginas.$pageId.tsx`:
  - Render `PublishBar` in the header with `status={page.status}` and `blocked={blocksDirty || detailsDirty}`.
  - `busy` = a layout save is in flight or a publish is running.
  - `onSaved` from both children sets `page.status` to `"CHANGED"` when it was `"PUBLISHED"` (`DRAFT` stays).
  - `onPublish` calls `publishLessonPage(pageId)` and replaces `page` with the response.
  - Errors show through `errorMessage`.
- [X] T023 [US1] Handle stale activities (research R7). Where the public `check`/`reveal` calls are made (the default `check` in `FE/components/lessons/ActivityContext.tsx`, and the server branches of `fillAnswerActions`, `multiBlankCheck`, `matchingActions` and the linked drag-and-drop server check in `FE/lib/pageBlocks.ts`), map an `ApiError` with status 404 to an error carrying the `pagePublish.activityChanged` message. Make the contexts' failure display show that message instead of the generic one. Check how each context renders `failed` and keep the change minimal: one shared helper in `FE/lib/pageBlocks.ts`.

**Checkpoint**: Edits are invisible to visitors until **Publicar**; the MVP is usable (statuses visible only in the builder).

---

## Phase 4: User Story 2 — New pages stay hidden until published (P1)

**Goal**: Never-published pages don't exist for visitors: not in the lesson view, page counts, next-lesson lookup or progress.

**Independent Test**: Quickstart scenarios 5 and 6.

### Tests for User Story 2

- [X] T024 [P] [US2] Add to `BT/lessons/PageDraftPublishIntegrationTest.java`:
  - A new page in a lesson with 2 published pages is `DRAFT` and absent from `GET /api/v1/lessons/{id}` (2 pages, in order).
  - After publish it appears at its position.
  - A lesson whose only page is a draft returns `pages: []`, and the previous lesson's `nextLessonId` skips it.
  - A new THEORY lesson's auto page is `DRAFT`.
  - Deleting a published page that has unpublished changes (`DELETE /admin/lesson-pages/{id}`) removes it from the public view at once and leaves no rows for it in `lesson_page_published_blocks` (checked with `JdbcTemplate`) (FR-017).
- [X] T025 [P] [US2] Add to `BT/progress/ProgressIntegrationTest.java`:
  - Course, unit and lesson totals ignore draft pages (empty units/lessons still listed with 0).
  - `PUT /api/v1/me/progress/pages/{draftPageId}` → 404 `LESSON_PAGE_NOT_FOUND`.
  - A completion survives publishing the page again.

### Implementation for User Story 2

- [X] T026 [US2] In `BE/lessons/repository/LessonRepository.java` `findNextNonEmptyLessonId`, change the `EXISTS` subquery to `… WHERE p.lesson_id = l.id AND p.published_at IS NOT NULL`, and update the javadoc ("at least one published page").
- [X] T027 [US2] In `BE/progress/repository/ProgressRepository.java`:
  - In `countByUnit` and `countByLesson`, change `LEFT JOIN lesson_pages p ON p.lesson_id = l.id` to `… ON p.lesson_id = l.id AND p.published_at IS NOT NULL`.
  - In `completedPageIds`, add `AND p.published_at IS NOT NULL`.
  - Update the class javadoc (counts over published pages).
- [X] T028 [US2] In `BE/progress/service/ProgressService.java` `markCompleted`, also throw `LessonPageNotFoundException` when the page isn't published (`pages.isPublished(pageId)` from T007, or `findById(...).filter(p -> p.publishedAt() != null)`).
- [X] T029 [US2] Verify `FE/components/admin/lessons/LessonPagesDialog.tsx` **Nueva página** still opens the builder for the new page, which now shows **Borrador** and an enabled **Publicar** through T022. No code change is expected; fix it only if the created page isn't passed through.

**Checkpoint**: Stories 1 and 2 together deliver the full "nothing reaches students before Publicar" guarantee.

---

## Phase 5: User Story 3 — See which pages need publishing (P2)

**Goal**: Status labels in the Páginas dialog and the builder.

**Independent Test**: Quickstart scenario 1 (step 3) plus the status checks in scenarios 2, 3 and 5.

- [X] T030 [P] [US3] Create `FE/components/admin/lessons/PageStatusBadge.tsx`, a named component wrapping Shadcn `Badge`, with the label from `pagePublish.status.<STATUS>`:
  - `DRAFT`: neutral/outline
  - `PUBLISHED`: green
  - `CHANGED`: amber

  Each also has an icon from lucide (e.g. `PencilLine`, `CheckCircle2`, `CircleDot`) so the state isn't conveyed by colour alone.
- [X] T031 [US3] Use `PageStatusBadge` in `FE/components/admin/lessons/PublishBar.tsx`, replacing the plain label from T019.
- [X] T032 [US3] Show `PageStatusBadge` next to each page title in `FE/components/admin/lessons/LessonPagesDialog.tsx`, the page list rendered around line 204. The list already reloads from `getAdminLessonPages` when the dialog opens, so returning from the builder shows the current state.

**Checkpoint**: The teacher can see what needs publishing from one screen (SC-004).

---

## Phase 6: User Story 4 — Discard unpublished changes (P2)

**Goal**: **Descartar cambios** resets the draft to the published version.

**Independent Test**: Quickstart scenario 7.

### Tests for User Story 4

- [X] T033 [P] [US4] Add to `BT/lessons/PageDraftPublishIntegrationTest.java`:
  - Discard after renaming the page, deleting a block, adding a block and re-linking an activity restores the exact admin blocks (ids, rows, children, content) and title. The result is `PUBLISHED`.
  - Discard on a never-published page → 409 `LESSON_PAGE_NOT_PUBLISHED`.
  - A non-admin → 403.

### Implementation for User Story 4

- [X] T034 [P] [US4] Create `BE/lessons/exception/LessonPageNotPublishedException.java` (message: "Esta página aún no se ha publicado."). Map it to 409 `LESSON_PAGE_NOT_PUBLISHED` in `BE/config/GlobalExceptionHandler.java`, next to `handleLessonImageInUse`.
- [X] T035 [US4] Add `discard(UUID id)` to `BE/lessons/service/LessonPageService.java`:
  - `lockAndReload(id)`, then `pages.lockPage(id)`.
  - If not published, throw `LessonPageNotPublishedException`.
  - `blocks.copyPublishedToDraft(id)`, then `pages.restoreText(id)`, and return `toAdmin`.
- [X] T036 [US4] Add `@PostMapping("/lesson-pages/{id}/discard")` to `BE/lessons/controller/LessonPageAdminController.java`.
- [X] T037 [P] [US4] Create `FE/components/admin/lessons/DiscardChangesDialog.tsx`, a named component. It's a Shadcn `AlertDialog` with `pagePublish.discardTitle`/`discardBody`, Cancel, and a destructive `discardConfirm` button. Props: `open`, `onOpenChange`, `onConfirm`, `busy`, `dirty` (shows `pagePublish.discardUnsaved` when true).
- [X] T038 [US4] In `FE/components/admin/lessons/PublishBar.tsx`, show **Descartar cambios** only when `status === "CHANGED"` and `onDiscard` is given. Clicking it opens `DiscardChangesDialog`.
- [X] T039 [US4] In `FE/routes/panel_.paginas.$pageId.tsx`, implement `onDiscard`:
  - Call `discardLessonPageChanges(pageId)`, then replace `page`.
  - Force `PageContentEditor` and `PageDetailsForm` to reload by bumping a `reloadKey` used as their React `key`, so the blocks and details are re-fetched.
  - When editors are dirty, pass `dirty` to `DiscardChangesDialog`, which then shows the extra line `pagePublish.discardUnsaved` ("También se perderán los cambios que no has guardado."). On confirm, the `reloadKey` remount drops the unsaved editor state; clear `blocksDirty`/`detailsDirty` so the leave-page guard doesn't fire.

**Checkpoint**: The teacher can throw away experiments in two clicks (SC-005).

---

## Phase 7: User Story 5 — Vista previa of the draft (FR-020)

**Goal**: A teacher-only view of one page's draft in the student layout. Activities are checked locally and no progress is recorded.

**Independent Test**: Quickstart scenario 8.

### Tests for User Story 5

- [X] T040 [P] [US5] Add to `BT/lessons/PageDraftPublishIntegrationTest.java`:
  - `GET /admin/lesson-pages/{id}/preview` returns the **draft** title and blocks, with linked blocks tagged (`activityId`/`activityRole`), non-playable activities left out, and admin content (e.g. `correctButtonId` present).
  - A student → 403.
  - Signed-out → 401.
  - Unknown id → 404.
  - A playable DRAG_DROP_LINKED block in the preview has `content.targetIds` (the existing targets in order) **and** `content.targets` (the accepted items); a MULTI_BLANK block has `blankIds` and `blanks`.

### Implementation for User Story 5

- [X] T041 [P] [US5] Create `BE/lessons/dto/LessonPagePreviewResponse.java`: record `(UUID id, String title, String description, UUID lessonId, String lessonTitle, List<PageBlockResponse> blocks)`.
- [X] T042 [US5] Add `preview(UUID id)` (read-only transaction) to `BE/lessons/service/LessonPageService.java`:
  - Load the page (404 if missing) and its lesson.
  - Build blocks with `PublicPageAssembler.blocksByPage(blocks.findByPage(id, BlockSet.DRAFT), true)` (admin-content mode from T008: `viewContent()` plus the derived `targetIds`/`blankIds`/`leftIds`/`rightIds`). Linked blocks are tagged and non-playable activities hidden exactly as in the public view.
  - Return the response using the **draft** title/description.
- [X] T043 [US5] Add `@GetMapping("/lesson-pages/{id}/preview")` to `BE/lessons/controller/LessonPageAdminController.java`.
- [X] T044 [US5] Add a `localChecks?: boolean` prop to `FE/components/lessons/BlockRenderer.tsx`. When it's true:
  - Give `ActivityProvider` the same local comparator the builder preview uses (see how `PageContentEditor`/`ActivityBlockCard` builds its local `check` from admin content, and move it into a shared helper in `FE/lib/pageBlocks.ts` if it's inline).
  - Fill-in, multi-blank and matching already check locally when the content carries `answers` / `blanks` / `pairs`.
  - Linked drag-and-drop reads `content.targetIds` (`LinkedDragDropBlockView.tsx:29`), which the preview now supplies (T008). Its check must use the local comparator `LinkedDragDropPreview` uses whenever `content.targets` is present.
  - With `localChecks` true, nothing may call `/api/v1/lesson-page-blocks/**`.
- [X] T045 [US5] Create `FE/routes/panel_.vista-previa.$pageId.tsx` (route `/panel_/vista-previa/$pageId`):
  - Admin guard copied from `panel_.paginas.$pageId.tsx` (`getMe` in `useEffect`; non-ADMIN → `/`, error → `/cuenta`).
  - Load `getLessonPagePreview(pageId)` in `useEffect`.
  - Render a prominent banner (`pagePublish.previewBanner`), the lesson title, the page title and description, and `<BlockRenderer blocks={preview.blocks} localChecks />`, styled like the `/lecciones/{id}` page body (reuse its layout classes).
  - No `ContinueBar`, page navigation or progress calls.
  - Not found → `pagePublish.previewNotFound`.
  - `seo` head with noindex wording like the other panel routes.
  - Let TanStack regenerate `FE/routeTree.gen.ts` by running `npm run dev` or `build`; never edit it by hand.
- [X] T046 [US5] In `FE/routes/panel_.paginas.$pageId.tsx`, pass `previewHref={`/panel/vista-previa/${pageId}`}` to `PublishBar`. In `PublishBar.tsx`, render **Vista previa** as a link button opening in a new tab (`target="_blank" rel="noopener"`), disabled with the same `publishBlocked` hint while edits are unsaved (the preview shows saved draft only).

**Checkpoint**: All stories are complete.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T047 [P] Update image usage across both versions in `BE/lessons/repository/LessonImageRepository.java`:
  - `META_COLUMNS` `usage_count` → `(SELECT count(DISTINCT x.id) FROM (SELECT id FROM lesson_page_blocks WHERE image_id = i.id UNION SELECT id FROM lesson_page_published_blocks WHERE image_id = i.id) x)`.
  - `findUsages` → the same UNION joined to pages/lessons, `SELECT DISTINCT` lesson › page (keep ORDER BY and LIMIT valid with DISTINCT).
  - Keep the "never SELECT data" rule.
  - Then add a test to `BT/lessons/LessonImageIntegrationTest.java`: an image referenced only by a published block (removed from the draft, not yet published) → `DELETE` 409 `LESSON_IMAGE_IN_USE`. After publishing the removal, the delete succeeds.
- [X] T048 [P] Final grep of `BT` for `/api/v1/lessons/`, `/check`, `/reveal` and `/me/progress` usages: confirm no integration test reads public content it built through admin endpoints without calling `publishPage` first (T016a), including tests added later in this feature.
- [X] T049 [P] Update the root `CLAUDE.md`:
  - New bullet **Page draft/publish** under Key implementation notes (back-end), summarising the mirror table, the state flag, the publish/discard copy, published-only public reads, preview and the `LESSON_PAGE_NOT_PUBLISHED` code.
  - Amend the **Lesson pages**, **Page content blocks** and **Course progress** bullets where they say content is immediately public.
  - Update the `/lecciones/{id}` and `/panel` rows of *Current pages* (status badges, Publicar/Descartar/Vista previa, `/panel/vista-previa/{pageId}`).
- [X] T050 Run `cd back-end && ./gradlew build` and `cd front-end && npm run build && npm run lint && npm run format`, and fix any issues.
- [X] T051 Browser verification (constitution): run every scenario of `specs/079-page-draft-publish/quickstart.md` against the local stack, with a teacher and a student session, including mobile width for the student view and the preview page. Record any deviation and fix it.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: after Setup. **Blocks all stories.** T008 (refactor) must pass the existing tests before T016 switches tables.
- **US1 (Phase 3)**: after Foundational. This is the MVP.
- **US2 (Phase 4)**: after Foundational. Logically independent of US1 (T026–T028 touch other files), but its publish step in tests and the UI uses T017/T018/T022 from US1. Do it after US1.
- **US3 (Phase 5)**: after US1 (T031 edits `PublishBar`). T030 and T032 can start right after Foundational.
- **US4 (Phase 6)**: after US1 (`PublishBar`, builder route). The back-end part (T033–T036) only needs Foundational.
- **US5 (Phase 7)**: after Foundational for the back-end (T040–T043). The front-end needs `PublishBar` (US1).
- **Polish (Phase 8)**: T047 can run any time after T001; T048 (final check) after all stories; T049–T051 last.
- **T016a** must ship together with T015–T018: once public reads switch to published content, existing tests need the publish step.

### Within each story

Write the tests first so they fail, then repository/service, then controller, then front-end.

### Parallel opportunities

- T002 ∥ T003; T010 ∥ T011, in parallel with the back-end Foundational tasks.
- US1: T012 (tests) ∥ T019 (`PublishBar`), while T013–T018 proceed sequentially in the services.
- After US1's back-end: US2 back-end (T026–T028), US4 back-end (T034–T036) and US5 back-end (T041–T043) touch different methods. T026/T027/T028 are separate files; T035/T042 both edit `LessonPageService.java`, so do them one after the other.
- Front-end: T030 ∥ T037 ∥ T044 (different files).
- Polish: T047 ∥ T048 ∥ T049.

### Parallel example: User Story 1

```text
Task: "T012 [US1] PageDraftPublishIntegrationTest (publish/visibility cases)"
Task: "T019 [US1] PublishBar.tsx"
then sequentially: T013 → T014 → T015 → T016 → T017 → T018 → T016a (one change with T015–T018) → T020 → T021 → T022 → T023
```

### Parallel example: after US1

```text
Task: "T026 [US2] LessonRepository.findNextNonEmptyLessonId"
Task: "T027 [US2] ProgressRepository counts"
Task: "T034 [US4] LessonPageNotPublishedException + handler"
Task: "T030 [US3] PageStatusBadge.tsx"
Task: "T037 [US4] DiscardChangesDialog.tsx"
```

---

## Implementation Strategy

### MVP first (User Story 1)

1. Phases 1–2: migration, model, repositories, assembler refactor (no behaviour change).
2. Phase 3 (US1): edits are invisible until **Publicar**.
3. **Stop and validate** with quickstart scenarios 2–4 and 9. On its own, this already stops half-finished edits reaching students.

### Incremental delivery

1. US1 → validate (MVP)
2. US2 → validate scenarios 5–6. New pages are hidden, which closes the remaining leak; ship US1 + US2 together.
3. US3 → status badges (scenario 1)
4. US4 → discard (scenario 7)
5. US5 → Vista previa (scenario 8)
6. Polish → image usage, test updates, `CLAUDE.md`, full quickstart in the browser

### Notes

- Never read `lesson_page_blocks` from a public path after T015/T016; only the admin and preview paths read the draft.
- `routeTree.gen.ts` is generated; don't edit it by hand.
- Commit after each task or logical group.
