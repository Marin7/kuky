---

description: "Task list for Page Content Blocks (Text)"
---

# Tasks: Page Content Blocks (Text)

**Input**: Design documents from `/specs/062-page-content-blocks/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus a pure unit test for the document normalizer, which runs locally. No front-end unit tests; UI is verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher adds/edits/deletes text blocks (P1), US2 = visitors read the blocks (P1), US3 = teacher reorders blocks (P2), US4 = blocks follow their page and are safe to display (P2)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V39__lesson_page_blocks.sql`: table `lesson_page_blocks` (id UUID PK default `gen_random_uuid()`, lesson_page_id UUID NOT NULL FK to `lesson_pages(id)` **ON DELETE CASCADE**, type VARCHAR(20) NOT NULL with `CHECK (type IN ('TEXT'))`, content JSONB NOT NULL, display_order INT NOT NULL, created_at/updated_at TIMESTAMPTZ NOT NULL default `now()`), index `lesson_page_blocks_page_order_idx` on `(lesson_page_id, display_order)`; no unique constraints — per [data-model.md](data-model.md)
- [X] T002 Add the Tiptap dependencies to `front-end/package.json` by running `npm install @tiptap/react @tiptap/pm @tiptap/starter-kit` in `front-end/` (add `@tiptap/extension-link` too if the installed starter-kit major does not bundle Link; check `node_modules/@tiptap/starter-kit` exports); commit the updated lockfile

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T003 [P] Create record `PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content, int displayOrder, Instant createdAt, Instant updatedAt)` in `BE/lessons/model/PageBlock.java`
- [X] T004 [P] Create `PageBlockNotFoundException` ("Bloque no encontrado.") and `PageBlockLimitException` ("Una página no puede tener más de 30 bloques.") in `BE/lessons/exception/`
- [X] T005 [P] Create DTO records in `BE/lessons/dto/`: `PageBlockResponse(UUID id, String type, JsonNode content)` (public), `PageBlockAdminResponse(id, lessonPageId, type, content, position, createdAt, updatedAt)` (`position` = display_order + 1), `CreatePageBlockRequest(@NotBlank String type, @NotNull JsonNode content)`, `UpdatePageBlockRequest(@NotNull JsonNode content)`, `ReorderPageBlocksRequest(@NotNull List<UUID> ids)`
- [X] T006 Register handlers in `BE/config/GlobalExceptionHandler.java`: `PageBlockNotFoundException` -> 404 `LESSON_PAGE_BLOCK_NOT_FOUND`; `PageBlockLimitException` -> 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED` (depends on T004)
- [X] T007 [P] Create `BE/lessons/service/RichTextDocument.java`: static helpers `normalize(JsonNode) -> JsonNode`, `visibleLength(JsonNode) -> int`, `isSafeHref(String) -> boolean` implementing research R2 — keep only `doc`/`paragraph`/`heading` (levels mapped to 2 or 3: 1–2 → 2, 3+ → 3)/`bulletList`/`orderedList`/`listItem`/`text`/`hardBreak`; marks only `bold`/`italic`/`link`; unknown nodes unwrapped to their text children; links kept only for `http`, `https`, `mailto`, `tel` or a same-site path starting with exactly one `/` (not `//`, no backslash/control characters), otherwise the link mark is dropped and the text kept; empty text nodes/containers removed; always returns a `doc` root; no Spring dependencies
- [X] T008 Add `lockPage(UUID pageId)` (`SELECT id FROM lesson_pages WHERE id = :id FOR UPDATE`) to `BE/lessons/repository/LessonPageRepository.java`
- [X] T009 Create `BE/lessons/repository/PageBlockRepository.java` (NamedParameterJdbcTemplate, `RowMapper<PageBlock>`, content read via `rs.getString` + `ObjectMapper`, written as `CAST(:c AS jsonb)`): `findByPage(pageId)` ordered by `display_order`, `findByLesson(lessonId)` (join `lesson_pages`, ordered by page `display_order` then block `display_order`), `findById(id)`, `countByPage(pageId)`, `insert(pageId, type, content, displayOrder)` (`RETURNING *`), `updateContent(id, content)` (sets `updated_at = now()`), `setOrder(id, displayOrder)`, `deleteById(id)` (depends on T003)
- [X] T010 Create `BE/lessons/service/PageBlockService.java` skeleton (class-level `@Transactional`; constants `MAX_BLOCKS = 30`, `TYPE_TEXT = "TEXT"`, `MAX_TEXT_LENGTH = 10_000`; constructor with `PageBlockRepository`, `LessonPageRepository`; private `toAdmin` mapper; private `compact(pageId)` rewriting positions to 0..n-1 in current order; private `normalizeContent(type, content)` that throws `IllegalArgumentException` for an unknown type or when visible text is 0 or > 10,000 — maps to `422 VALIDATION_ERROR` via the existing handler) (depends on T005, T007, T008, T009)
- [X] T011 [P] Create `FE/lib/pageBlocks.ts`: constants `PAGE_BLOCK_MAX = 30`, `TEXT_BLOCK_MAX_LENGTH = 10000`; types `RichTextNode`/`RichTextDoc`, `PageBlock {id, type: "TEXT", content}`, `AdminPageBlock extends PageBlock {lessonPageId, position, createdAt, updatedAt}`; admin API calls using the same `apiCall` pattern/`ApiError` as `FE/lib/lessonPages.ts`: `listPageBlocks(pageId)`, `createTextBlock(pageId, content)`, `updateBlock(id, content)`, `reorderBlocks(pageId, ids)`, `deleteBlock(id)`
- [X] T012 [P] Add Spanish/English/Romanian strings to `FE/i18n/locales/{es,en,ro}.ts` for: "Edit content", empty state, add text block, save/cancel, block position labels, move up/down, delete confirmation, toolbar labels (bold, italic, section heading, subheading, bullet list, numbered list, link), link URL prompt, block limit reached, empty/too-long text errors, unsaved-changes warning, page not found

**Checkpoint**: foundation ready — user stories can begin.

---

## Phase 3: User Story 1 — Teacher adds, edits and deletes text blocks (Priority: P1)

**Goal**: the teacher opens a page's content editor, adds formatted text blocks, edits and deletes them; limits and permissions enforced.

**Independent Test**: In the panel, choose **Edit content** on a page, add a block with a heading, bold text, a list and a link, save; edit it; add and delete a second block; try an empty block and the 31st block. (Visitor display is covered by US2.)

- [X] T013 [US1] Implement in `PageBlockService`: `listAdmin(pageId)` (throws the existing `LessonPageNotFoundException` if the page is missing), `create(pageId, type, content)` (lock page via `lockPage`, refuse at 30 with `PageBlockLimitException`, normalize, append at `count`), `update(id, content)` (find, lock its page, re-read, normalize, `updateContent`; type unchanged), `delete(id)` (find, lock page, delete, `compact`) (depends on T010)
- [X] T014 [US1] Create `BE/lessons/controller/PageBlockAdminController.java` under `/api/v1/admin`: `GET /lesson-pages/{pageId}/blocks` -> 200 list; `POST /lesson-pages/{pageId}/blocks` (`@Valid CreatePageBlockRequest`) -> 201; `PUT /lesson-page-blocks/{id}` (`@Valid UpdatePageBlockRequest`) -> 200; `DELETE /lesson-page-blocks/{id}` -> 204 (ADMIN is already enforced by the `/api/v1/admin/**` matcher) (depends on T013)
- [X] T015 [US1] Add `GET /api/v1/admin/lesson-pages/{id}` returning `LessonPageAdminResponse` (the editor needs the page title, description and lesson id for context and the back link) — new `getAdmin(id)` in `BE/lessons/service/LessonPageService.java` and the endpoint in `BE/lessons/controller/LessonPageAdminController.java`; add `getLessonPage(pageId)` to `FE/lib/lessonPages.ts`
- [X] T016 [P] [US1] Create `FE/components/admin/lessons/TextBlockEditor.tsx`: Tiptap editor (`immediatelyRender: false`; headings limited to levels 2 and 3; bold, italic, bullet list, ordered list, history; Link extension with `openOnClick: false`, `autolink: false`; code, blockquote, strike, horizontal rule, code block disabled) with a toolbar built from Shadcn buttons/toggles, a link action that prompts for a URL (accepts `https://…`, `mailto:`, `tel:` or a `/path`), visible-character counter against 10,000, and explicit **Save** / **Cancel** buttons; exposes `dirty` state to its parent (compare `getJSON()` to the saved content)
- [X] T017 [US1] Create `FE/components/admin/lessons/PageContentEditor.tsx`: loads the page's blocks via `listPageBlocks`, shows the empty state, an "Add text block" button (disabled with a message at 30), each block in view/edit mode with Edit and Delete (Shadcn `AlertDialog` confirmation), shows server error messages for empty/too-long/limit cases, and reports whether any block is dirty to the route (depends on T011, T012, T016)
- [X] T018 [US1] Create admin route `FE/routes/panel_.paginas.$pageId.tsx` (same admin guard and layout pattern as `FE/routes/panel_.quizzes.$quizId.tsx`): loads the page via `getLessonPage` (not found -> message with back link), shows its title/description as read-only context, renders `PageContentEditor`, and a back link to the panel's Lecciones tab; never edit `routeTree.gen.ts` (it regenerates) (depends on T015, T017)
- [X] T019 [US1] Add an "Edit content" action per page in `FE/components/admin/lessons/LessonPagesDialog.tsx` that navigates to `/panel/paginas/{pageId}` (depends on T018)
- [X] T020 [US1] Add the unsaved-changes guard (FR-020): in `FE/routes/panel_.paginas.$pageId.tsx` use the TanStack Router blocker plus a `beforeunload` handler while `PageContentEditor` reports a dirty block, with the Spanish warning text from T012; `beforeunload` registration must live in `useEffect` (SSR) (depends on T018)
- [X] T021 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/PageBlockIntegrationTest.java` (follow `LessonPageIntegrationTest` setup): create appends at the end; formatting preserved for allowed nodes; update changes only content; delete compacts positions; 31st block -> 409 `LESSON_PAGE_BLOCK_LIMIT_REACHED`; empty visible text and > 10,000 characters -> 422; unknown type -> 422; student and signed-out requests -> 403/401 on every admin endpoint; unknown page/block -> 404

**Checkpoint**: US1 complete — the teacher can author blocks (verify via the editor and the admin GET).

---

## Phase 4: User Story 2 — Visitors read the page's content (Priority: P1)

**Goal**: the public lesson page shows each page's blocks below title/description, in order, with formatting; pages without blocks are unchanged.

**Independent Test**: As a signed-out visitor open a page with three text blocks and confirm order, formatting, and link behaviour; open a page with none and confirm it is unchanged; move between pages with next/previous.

- [X] T022 [US2] Add `List<PageBlockResponse> blocks` to `BE/lessons/dto/LessonPageResponse.java` and update `LessonPageService.getLessonView` in `BE/lessons/service/LessonPageService.java` to load all of the lesson's blocks once via `PageBlockRepository.findByLesson`, group them by page and attach (empty list for pages without blocks); inject `PageBlockRepository` (depends on T009)
- [X] T023 [P] [US2] Update `FE/lib/lessonPages.ts`: `LessonPage` gains `blocks: PageBlock[]` (import the type from `FE/lib/pageBlocks.ts`)
- [X] T024 [P] [US2] Create `FE/components/lessons/RichTextDocument.tsx`: recursive renderer mapping `paragraph`→`p`, `heading` level 2/3→`h2`/`h3`, lists, `listItem`, `hardBreak`, marks `bold`→`strong`, `italic`→`em`, `link`→`a`; unknown node/mark types render their children/plain text; links re-validated with the same rule as `RichTextDocument.isSafeHref` (failing → plain text); external `http(s)` links use `target="_blank" rel="noopener noreferrer"`, `mailto:`/`tel:` open normally, same-site `/paths` use a plain anchor (same tab); long words and URLs wrap (`break-words`); no `dangerouslySetInnerHTML`
- [X] T025 [US2] Create `FE/components/lessons/BlockRenderer.tsx`: renders a page's blocks as a vertical stack with consistent spacing, dispatching on `type` (`TEXT` → `RichTextDocument`; unknown types render nothing), and renders nothing at all (no wrapper, no gap) when the list is empty (depends on T024)
- [X] T026 [US2] Render `BlockRenderer` below the title/description of the current page in `FE/routes/lecciones.$lessonId.tsx`, keeping the existing `?pagina=N` clamping, navigation and "no content yet" behaviour unchanged (depends on T023, T025)
- [X] T027 [P] [US2] Extend `PageBlockIntegrationTest.java`: `GET /api/v1/lessons/{id}` without authentication includes each page's `blocks` in order, `[]` for pages without blocks, and only the requesting lesson's blocks (depends on T021, T022)

**Checkpoint**: US1 + US2 complete — authoring and reading work end to end (MVP).

---

## Phase 5: User Story 3 — Teacher reorders blocks (Priority: P2)

**Goal**: the teacher moves a block up or down and the new order is what visitors see.

**Independent Test**: With blocks A, B, C move C to the top and confirm the editor and the visitor page show C, A, B; confirm the first block has no "up" and the last no "down".

- [X] T028 [US3] Add `reorder(pageId, ids)` to `BE/lessons/service/PageBlockService.java`: lock the page, require `ids` to be exactly the page's current block ids (no missing/extra/duplicates, else `IllegalArgumentException` → 422), write positions 0..n-1, return the ordered admin list (depends on T013)
- [X] T029 [US3] Add `PUT /api/v1/admin/lesson-pages/{pageId}/blocks/order` (`@Valid ReorderPageBlocksRequest`) -> 200 list in `BE/lessons/controller/PageBlockAdminController.java` (depends on T028)
- [X] T030 [US3] Add Move up / Move down controls per block in `FE/components/admin/lessons/PageContentEditor.tsx` (hidden on the first/last block and when there is a single block; call `reorderBlocks` with the full id list and update the list from the response) (depends on T017, T029)
- [X] T031 [P] [US3] Extend `PageBlockIntegrationTest.java`: reorder valid permutation persists and is returned by the public view; mismatched/duplicate/missing ids -> 422; positions stay contiguous after reorder then delete; non-teacher -> 403/401 (depends on T021, T029)

**Checkpoint**: US3 complete.

---

## Phase 6: User Story 4 — Blocks follow their page and are safe to display (Priority: P2)

**Goal**: blocks are removed with their page, survive lesson moves, and hostile content never reaches visitors.

**Independent Test**: Delete a page that has blocks and confirm they're gone; move a lesson to another unit and confirm its pages keep their blocks; submit script/handler/unsafe-link content and confirm the stored and displayed result is neutralized.

- [X] T032 [P] [US4] Create `back-end/src/test/java/com/kuky/backend/lessons/RichTextDocumentTest.java` (pure unit, no Spring): `<script>`-style/unknown nodes unwrapped to text; `onclick`/unknown attrs dropped; links `javascript:`, `data:`, `//evil.com`, `/\evil.com`, `vbscript:` stripped to plain text while `https://`, `mailto:`, `tel:`, `/unidades/abc` kept; heading levels 1 and 4–6 mapped to the permitted two; images/tables/code/colour marks dropped with text kept; empty paragraphs and whitespace-only documents yield zero visible length; text over 10,000 characters measured correctly; pasted multi-level nested lists keep only list/listItem structure (depends on T007)
- [X] T033 [P] [US4] Extend `PageBlockIntegrationTest.java`: deleting a page cascades to its blocks (`lesson_page_blocks` count 0); moving a lesson to another unit keeps every page's blocks; submitting hostile content via the admin POST returns 201 with the **normalized** document and the public view returns the same normalized content (depends on T021, T022)

**Checkpoint**: all user stories complete.

---

## Phase 7: Polish & Cross-Cutting

- [X] T034 Run `./gradlew build` in `back-end/` and `npm run lint && npm run format && npm run build` in `front-end/`; fix any issues
- [X] T035 Verify in the running app per [quickstart.md](quickstart.md): admin editor flows (add/format/edit/reorder/delete/limit/unsaved warning), visitor view (signed out, order, link behaviour, page-to-page navigation without loading delay, page without blocks unchanged), phone-width viewport (no horizontal scroll with a very long word/URL), and student/signed-out access to admin endpoints refused; capture any issues and fix them
- [X] T036 Update `CLAUDE.md`: add a **Page content blocks** key-implementation note (table, JSON document format and server-side normalization, 30-block/10,000-char limits, endpoints, page-row lock, editor route) and update the `/lecciones/{id}` and `/panel` rows in **Current pages**; leave the plan pointer as is

---

## Dependencies & Execution Order

- **Setup (T001–T002)** → **Foundational (T003–T012)** → user stories. Within Foundational: T003/T004/T005/T007/T011/T012 are independent; T006 needs T004; T008 is independent; T009 needs T003; T010 needs T005, T007, T008, T009.
- **US1** needs Foundational. **US2** needs Foundational and can start in parallel with US1 on the back end (T022) and renderer (T024–T026); its end-to-end check needs US1 (or direct API/DB inserts) to have blocks to show. **US3** needs US1 (service/controller/editor). **US4** needs Foundational for the unit test, and US1/US2 for the integration tests.
- Story priority order: US1 → US2 (MVP) → US3 → US4.

### Parallel opportunities

- Foundational: T003, T004, T005, T007, T008, T011, T012 together.
- US1: T016 (editor component) in parallel with T013–T015 (back end); T021 (tests) once T014 exists.
- US2: T023 and T024 in parallel with T022.
- US4: T032 can run as soon as T007 is done, even before US1.

## Implementation Strategy

- **MVP**: Phases 1–4 (US1 + US2): the teacher can author text blocks and visitors can read them. Stop and verify in the browser here.
- **Increment**: US3 (reordering), then US4 (cascade/safety tests; the safety rules themselves are already built in T007/T024, US4 locks them in with tests).
- Because the normalizer (T007) is foundational, safety is never "added later" — every story already stores and renders only whitelisted content.
