# Research: Group Blocks on a Lesson Page

## D1 — Where children live

**Decision**: Same table, new nullable self-FK `parent_block_id` (`ON DELETE CASCADE`).
**Rationale**: Children are ordinary blocks (TEXT/IMAGE/BUTTON/TEXT_INPUT) with their own validators, image FK (`ON DELETE RESTRICT`), editors and endpoints; a self-reference reuses all of it. Cascade gives "delete group deletes contents" for free (FR-009) and page/lesson deletion already cascades to blocks.
**Alternatives**: (a) child table `lesson_page_group_items` — duplicates type/content/image columns and every endpoint; (b) store children inside the GROUP's JSONB — loses the image FK (`RESTRICT` protection of in-use library images), per-child ids/endpoints and validators.

## D2 — Numbering of children vs top level

**Decision**: Top-level blocks keep contiguous `display_order`/`row_index` among themselves; children have their own contiguous `display_order` within their group, `row_index = 0`.
**Rationale**: Keeps every existing invariant (rows of 1–3, row-major order) untouched for top-level; legacy pages need no backfill. Requires all position queries to be scoped (`parent_block_id IS NULL` / `= :group`).
**Alternatives**: one global sequence with flattened rows — breaks "row-major along display_order" and makes ungroup/limit logic harder.

## D3 — How arrangement changes are saved

**Decision**: Extend `PUT …/blocks/layout` to carry `groups` (`{groupId:[childId…]}`) beside `rows`; the page's complete arrangement, validated purely and applied under the page lock.
**Rationale**: One atomic, idempotent call covers move-in, move-out, move-between, reorder-inside and top-level moves, matching today's "every drop is one optimistic save, reverted on failure" (FR-012). Concurrent edits cannot leave a group over 4 or orphaned.
**Alternatives**: per-operation endpoints (move-into/out/reorder) — many endpoints, partial-failure states, no single revert.

## D4 — Creating an element directly inside a group

**Decision**: Optional `parentId` on `POST …/blocks`; appended last in the group. 409 `GROUP_FULL` at 10.
**Rationale**: Avoids "create on page then move" round trips and a transient state where the page block limit blocks a creation that is allowed once grouped (no change in total count, but keeps UX simple).
**Alternatives**: always create top-level then move via layout — two calls, flicker, worse failure story.

## D5 — Delete vs ungroup

**Decision**: Delete uses the existing `DELETE` (cascade); ungroup is `POST …/{id}/ungroup`, promoting children to top-level rows in order at the group's position.
**Rationale**: Matches the clarified FR-009/FR-017. Ungroup can never exceed the limit (the group row disappears).
**Alternatives**: ungroup as a layout call (client moves children out one by one) — the client would have to reproduce positions; a dedicated server action is simpler and race-free.

## D6 — Read shape

**Decision**: Responses list top-level blocks only; `GROUP` blocks carry `children`. Non-group blocks omit it.
**Rationale**: The public renderer and builder already iterate top-level rows; nesting makes a group a single renderable unit, and the public page keeps client-side navigation (one query/one response).
**Alternatives**: flat list with `parentId` — pushes tree assembly to every consumer.

## D7 — Limit counting

**Decision**: The existing block limit (now 100) counts every block row of the page (groups and children) — `countByPage` unchanged.
**Rationale**: Matches the spec (FR-010) with no new code path and bounds page size/payload.

## D8 — Empty group on the public page

**Decision**: Public `GroupBlockView` returns `null` for a group without children; the builder still shows the framed empty drop area.
**Rationale**: FR-014/FR-016 — visitors never see an empty frame; the teacher needs the target.

## D9 — Builder interaction

**Decision**: Extend the existing dnd-kit setup (6 px activation, optimistic save) with in-group drop zones, plus button equivalents (move into previous/next group, move out, up/down inside) so drag is never required (matches how rows work today).
**Rationale**: Consistency with spec 065 and accessibility; no new dependency.
