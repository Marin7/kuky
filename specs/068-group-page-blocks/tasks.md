---

description: "Task list for Group Blocks on a Lesson Page"
---

# Tasks: Group Blocks on a Lesson Page

**Input**: Design documents from `/specs/068-group-page-blocks/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Tests**: Back-end tests are included (project convention: one `*IntegrationTest` per feature, run in CI against Postgres and skipped locally) plus a pure unit test for the layout validation, which runs locally. The front-end has no test runner, so the pure layout functions and the UI are verified in a running browser per the constitution.

**Organization**: Grouped by user story. Back-end paths are under `back-end/src/main/java/com/kuky/backend/` (abbreviated `BE/`); front-end paths under `front-end/src/` (abbreviated `FE/`). Builds on specs 062–067: blocks, rows and the builder already exist in `BE/lessons/` and `FE/components/admin/lessons/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on incomplete tasks)
- **[Story]**: US1 = teacher groups elements in the page builder (P1), US2 = visitors see a group as one framed unit on the lesson page (P1)

---

## Phase 1: Setup

- [X] T001 Create migration `back-end/src/main/resources/db/migration/V44__lesson_page_block_groups.sql` per [data-model.md](data-model.md): drop and re-add `lesson_page_blocks_type_check` as `CHECK (type IN ('TEXT','IMAGE','BUTTON','TEXT_INPUT','GROUP'))`; `ALTER TABLE lesson_page_blocks ADD COLUMN parent_block_id UUID REFERENCES lesson_page_blocks (id) ON DELETE CASCADE;` add `CHECK (type <> 'GROUP' OR parent_block_id IS NULL)` (name it `lesson_page_blocks_group_no_nesting_check`); `CREATE INDEX lesson_page_blocks_parent_idx ON lesson_page_blocks (parent_block_id, display_order);`. No backfill (V43 is the latest existing migration; `type` is `VARCHAR(20)`, `GROUP` fits).

---

## Phase 2: Foundational (blocks all user stories)

**CRITICAL**: no user story work can begin until this phase is complete.

- [X] T002 [P] Create `BE/lessons/exception/GroupFullException.java` (message "Un grupo no puede tener más de 4 elementos.") and map it in `BE/config/GlobalExceptionHandler.java` to `409` with `{"error":"GROUP_FULL","message":...}` next to the `PageBlockLimitException` handler
- [X] T003 Add `UUID parentBlockId` to the `PageBlock` record in `BE/lessons/model/PageBlock.java` (update the Javadoc: null = top-level, set = child of that group) and read `parent_block_id` in `BLOCK_MAPPER` of `BE/lessons/repository/PageBlockRepository.java`; fix every `new PageBlock(...)` call site (depends on T001)
- [X] T004 Make `PageBlockRepository` parent-aware (depends on T003): `findByPage`/`findByLesson` return top-level rows first then children, ordered `parent_block_id NULLS FIRST, display_order` (callers group by parent); add `findChildren(UUID groupId)`, `countChildren(UUID groupId)`, `insert(..., UUID parentId)` (children get `row_index = 0` and `display_order` supplied by the caller; top-level insert keeps today's `row_index` subquery but only over `parent_block_id IS NULL`), `setParent(UUID id, UUID parentIdOrNull)`, and `countTopLevel(UUID pageId)`. `countByPage` stays "all rows of the page" (limit, FR-010). Make sure no query that derives top-level positions/rows counts children
- [X] T005 [P] Extend DTOs additively: `BE/lessons/dto/CreatePageBlockRequest.java` gets optional `UUID parentId`; `BE/lessons/dto/PageLayoutRequest.java` gets `Map<UUID, List<UUID>> groups` (nullable → treated as `{}`); `BE/lessons/dto/PageBlockResponse.java` and `PageBlockAdminResponse.java` get `List<…> children` (JSON omitted when null via `@JsonInclude(NON_NULL)`; set only for `GROUP`, `[]` when empty; children carry `row` = 0/ignored — document in Javadoc)
- [X] T006 [P] Extend `FE/lib/pageBlocks.ts`: add `GROUP_MAX_CHILDREN = 4` (comment: mirrors `PageBlockService.MAX_GROUP_CHILDREN`), `GroupBlock` (`type: "GROUP"`, `content: Record<string, never>`, `children: GroupChild[]` where `GroupChild` = the four non-group block types without `row`) and `AdminGroupBlock`; extend the `PageBlock`/`AdminPageBlock` unions; extend `groupIntoRows` to keep working on top-level only; add `createGroupBlock(pageId)` (POST `{type:"GROUP", content:{}}`), a `parentId` option on the four existing create helpers, `ungroupBlock(id)` (POST `/admin/lesson-page-blocks/{id}/ungroup`) and extend the layout save call to send `{rows, groups}`

**Checkpoint**: schema, model, DTO shapes, error code and client types exist; nothing user-visible yet.

---

## Phase 3: User Story 1 - Teacher groups several elements into one block (Priority: P1)

**Goal**: In the page builder the teacher adds a group, puts up to 4 elements into it (new or existing), takes them out, reorders them, ungroups or deletes the group, and moves the group like any block.

**Independent Test**: Follow [quickstart.md](quickstart.md) manual steps 1–7 and 10: build a group of four, reload and confirm the same contents/order, move the group as a whole, ungroup, delete with the count confirmation, and confirm non-teachers are refused.

### Tests for User Story 1

- [X] T007 [P] [US1] Extend pure unit test `back-end/src/test/java/com/kuky/backend/lessons/PageLayoutTest.java` for the new `validate(rows, groups, existingBlocksById)` rules: valid mix of rows and groups; every block exactly once across rows+groups; unknown/duplicate id → 422; group key not a `GROUP` or not in `rows` → 422; a `GROUP` id inside a group list → 422 (no nesting); a group list of 5 → `GroupFullException`; rows keep 1–3/non-empty rules; null groups = `{}`
- [X] T008 [P] [US1] Create `back-end/src/test/java/com/kuky/backend/lessons/GroupBlockIntegrationTest.java` (CI-only, mirror `PageBlockLayoutIntegrationTest`): create group (own row, `content:{}`, `children:[]`); add children of each type with `parentId`, appended in order; 5th child → 409 `GROUP_FULL`; `parentId` of a non-group / other page's group → 422; `GROUP` with `parentId` → 422; layout moves a top-level block into a group, out, between groups, reorders inside, and a failed (invalid) layout changes nothing; ungroup promotes children as own rows in order at the group's position; delete group cascades children and compacts rows; delete child compacts the group; shared 30 limit counts groups and children; image used by a grouped IMAGE block still gives 409 `LESSON_IMAGE_IN_USE` on image delete; non-ADMIN and signed-out calls → 403/401

### Implementation for User Story 1

- [X] T010 [US1] Extend `BE/lessons/service/PageLayout.java`: new `validate(List<List<UUID>> rows, Map<UUID,List<UUID>> groups, Map<UUID,String> typeById)` implementing the rules of T007 (keep `MAX_PER_ROW = 3`; add `MAX_GROUP_CHILDREN = 4`, mirrored by `GROUP_MAX_CHILDREN` in the front-end); keep a delegating overload for the old signature if other callers exist (depends on T002)
- [X] T011 [US1] Extend `BE/lessons/service/PageBlockService.java` (depends on T004, T005, T010): add `TYPE_GROUP`, `MAX_GROUP_CHILDREN = 4`; `normalizeContent` accepts `GROUP` and returns `{}`; `create(...)` takes `parentId` — for a `GROUP` type reject `parentId` (422); with `parentId` lock the page, load the parent (404 `PAGE_BLOCK_NOT_FOUND` if missing), require `type = GROUP` and same page (else 422), 409 `GROUP_FULL` at 4, append with `display_order = childCount`, still enforce the 30-block page limit over all rows; `applyLayout` validates rows+groups, then writes top-level positions/rows and, per group, `setParent` + child `display_order` (children `row_index = 0`), clearing `parent_block_id` for blocks now top-level, all under the page lock; `delete` of a child compacts that group's `display_order`, of a top-level block compacts top-level (cascade removes a group's children); `compact(...)` and every position computation scoped to top-level; `toAdmin` nests `children` for groups; new `ungroup(UUID id)`: lock, require `GROUP` (422 otherwise), insert children as top-level rows in order at the group's position (shift later top-level rows, each child its own row), clear their parent, delete the group, compact
- [X] T012 [US1] Add `POST /lesson-page-blocks/{id}/ungroup` to `BE/lessons/controller/PageBlockAdminController.java` (returns the page's top-level blocks); pass `parentId` and `groups` through the existing create/layout endpoints; `listAdmin` returns top-level blocks with `children`
- [X] T013 [P] [US1] Extend `FE/lib/pageLayout.ts` with group-aware pure functions on a `PageArrangement = { rows: Layout; groups: Record<string, string[]> }` (existing row functions untouched, they keep operating on `rows`): `moveIntoGroup(arr, id, groupId, index?)` (refuses a full group, a `GROUP` id or a non-top-level target), `moveOutOfGroup(arr, id, rowIndex?)` (own new row, default right after its group), `moveInGroup(arr, id, delta)` (up/down inside), `moveBetweenGroups`; each returns a NEW arrangement or `null` when not allowed / unchanged, and `arrangementsEqual`; moving a top-level block while it is in `rows` keeps using `moveToNewRow`/`moveBeside` etc. (depends on T006)
- [X] T014 [P] [US1] Create `FE/components/lessons/GroupBlockView.tsx` (named export, props `{children: ReactNode, empty?: boolean}` or `{group, renderChild}` — keep it presentational and shared with the builder preview): a visible frame (`rounded-lg border bg-card/30 p-4 space-y-4`), children stacked vertically; returns `null` when there are no children and it is the public view. Add `GROUP` to `BlockView` in `FE/components/lessons/BlockRenderer.tsx` rendering children through the existing per-type views (needed by both stories; coordinate with T022)
- [X] T015 [US1] Create `FE/components/admin/lessons/GroupBlockCard.tsx`: framed card with header "Grupo · n/4" (i18n), the children as compact block cards each with Edit / Delete / move up / move down / **Sacar del grupo** buttons, a per-group **Añadir** menu (text, image, button, text box; disabled with a hint at 4/4) that calls the create helpers with `parentId`, and **Desagrupar** / **Eliminar** actions (delete confirmation states the number of elements, FR-009); an empty group shows a clear drop area; reuses `ButtonBlockEditor`/`TextInputBlockEditor`/`TextBlockEditor`/`ImageBlockEditor` for editing a child (depends on T006, T013, T014)
- [X] T016 [US1] Extend `FE/components/admin/lessons/BlockDropZone.tsx` with an in-group drop zone (droppable id carries the group id; disabled when the group has 4 children; highlighted when it is a valid target) (depends on T013)
- [X] T017 [US1] Extend `FE/components/admin/lessons/PageContentEditor.tsx` (depends on T006, T013, T015, T016): **Añadir grupo** action creating an empty group; render `GROUP` blocks with `GroupBlockCard`; keep top-level blocks' move-into-previous/next-group buttons beside the existing move buttons; dnd-kit `onDragEnd` resolves drops on a group zone to `moveIntoGroup` and on a top-level zone to the existing row functions or `moveOutOfGroup` when the dragged block was a child; every change is one optimistic `PUT …/layout` with `{rows, groups}`, reverted with an error if it fails and with the leave-page guard raised while in flight; a refused move (full group, nested group) shows the clear message; dragging stays disabled while a block editor is open; "page limit reached" message also applies to adding into groups
- [X] T018 [P] [US1] Add i18n strings to `FE/i18n/locales/es.ts`, `en.ts`, `ro.ts`: add group, group header ("Grupo · {{count}}/4"), group full, add to group, take out of group, move into previous/next group, ungroup, delete group + confirmation with count, nested-group refused, empty group hint

**Checkpoint**: the teacher can build, arrange, ungroup and delete groups; US1 is testable on its own (including through the API).

---

## Phase 4: User Story 2 - Visitors see a group as one unit (Priority: P1)

**Goal**: A visitor sees each group framed, with its elements stacked in order, taking part in the row layout like any block; empty groups are invisible; pages without groups are unchanged.

**Independent Test**: [quickstart.md](quickstart.md) steps 8–9: signed out, desktop and phone width.

- [X] T019 [US2] Nest children in the public view: update `BE/lessons/service/LessonPageService.java#getLessonView` to build top-level `PageBlockResponse`s and attach each group's `children` (ordered by their `display_order`, no `row`), using the single `findByLesson` result; non-group blocks omit `children`; verify `LessonViewResponse`/`LessonPageResponse` serialisation (depends on T004, T005)
- [X] T020 [P] [US2] Extend `GroupBlockIntegrationTest` (T008) with public-view cases: nested `children` in order, empty group → `children: []`, a page without groups serialises exactly as before (no `children` key on other blocks), image child content carries `imageId/version`
- [X] T021 [US2] Wire the public renderer in `FE/components/lessons/BlockRenderer.tsx` (depends on T014): `BlockView` handles `GROUP` by rendering `GroupBlockView` with each child through `BlockView`; a group is one cell of the row grid (`ROW_GRID_CLASSES` unchanged); empty group renders nothing; typing in a grouped `TEXT_INPUT` uses its own local state; confirm `FE/routes/lecciones.$lessonId.tsx` needs no change
- [ ] T022 [US2] Verify in the browser per [quickstart.md](quickstart.md) 8–9 (no horizontal scroll at phone width, group beside other blocks, unchanged legacy page); fix layout classes in `GroupBlockView.tsx` if the frame overflows its grid cell (`min-w-0`)

**Checkpoint**: both stories work end to end.

---

## Phase 5: Polish & Cross-Cutting

- [X] T023 [P] Run `./gradlew build` (back-end) and `npm run lint && npm run build` (front-end); fix findings
- [ ] T024 Walk through all of [quickstart.md](quickstart.md) in a running browser (`./gradlew bootRun --args='--spring.profiles.active=local'` + `npm run dev`), including a failed save (stop the back-end mid-move) to confirm the revert and error
- [X] T025 [P] Update `CLAUDE.md`: add a **Page groups** bullet under Key implementation notes (type `GROUP`, `parent_block_id` self-FK cascade, max 4 / no nesting / vertical stack / visible frame, extended layout endpoint with `groups`, `ungroup`, `GROUP_FULL`, public/admin `children`, limits mirrored in `PageLayout.MAX_GROUP_CHILDREN` ↔ `GROUP_MAX_CHILDREN`), and mention groups in the `/lecciones/{id}` and `/panel` page rows

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 and US2 (US2's back-end part T019 only needs Phase 2; its front-end part needs T014).
- Within US1: T010 → T011 → T012 (back-end); T013 → T015/T016 → T017 (front-end); T007/T008 before or alongside their implementation, T014 and T018 independent.
- Phase 5 after both stories.

### Parallel opportunities

- Phase 2: T002, T005, T006 in parallel (T003 → T004 sequential).
- US1: T007, T008, T013, T014, T018 can start in parallel once Phase 2 is done; back-end (T010–T012) and front-end (T013–T017) streams are independent until manual verification.
- US2: T019 and T014/T021 in parallel streams.

## Implementation Strategy

- **MVP**: Phases 1–2 + US1 + T019/T021 — a teacher can group and visitors see it. Both stories are P1; US1 alone is demonstrable through the builder and the API, but the feature is only useful with US2, so ship them together.
- Increment order: migration + model → back-end rules and tests → builder UI → public view → polish.
- Out of scope (do not add): group titles/styles, inner rows or grids, nesting, per-group limits other than 4.

---

## Revision 2026-12-05: bigger groups, two per row, 100 blocks

Done after the first implementation (see Revision in [spec.md](spec.md)): group limit 4 → 10 and page limit 30 → 100 (`PageBlockService.MAX_BLOCKS`, `PageLayout.MAX_GROUP_CHILDREN`, `GROUP_MAX_CHILDREN`, `PAGE_BLOCK_MAX`); children now have a per-group `row_index` and sit in rows of up to 2 (`PageLayout.MAX_GROUP_PER_ROW`, `GROUP_MAX_PER_ROW`); the layout request's `groups` is `{groupId: [[id…]…]}`; builder drop zones between a group's rows and beside its children; public group renders each child row as a grid. **V44 is unchanged** (no schema change was needed; it was already applied to `kuky_dev`, so it must not be edited).

- [X] T026 Back-end: limits, nested group rows in `PageLayout`/`PageBlockService`/`PageBlockRepository`, DTO + test updates
- [X] T027 Front-end: group rows in `lib/pageLayout.ts`, `PageContentEditor`, drop zones, public `BlockRenderer`
- [X] T028 Docs: spec, plan, data-model, contracts, quickstart, `CLAUDE.md`
