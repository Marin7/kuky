# Research: Matching Activity Block

## Decisions

1. **Block type and storage** — new type `MATCHING` in `lesson_page_blocks`; content `{prompt, explanation, leftIds, rightIds, pairs:[{leftId, rightId}]}`. *Rationale*: identical to specs 074–076 (links only in content, no link columns, no new endpoint). *Rejected*: a separate pairs table (adds joins/locking for ≤ 10 pairs).
2. **Linkable block types** — `BUTTON`, `TEXT`, `IMAGE` of the same page, top level or inside a group; either side may mix types (clarification). A block belongs to at most one activity of any kind and cannot be on both sides. *Rationale*: reuses `requireLinks` (generalised per role: right-type set instead of one type). *Rejected*: only buttons (user chose mixed).
3. **One-to-one key** — `pairs` has at most one entry per left id and one per right id; extra right items are distractors; playable needs every existing left item paired. *Rationale*: clarification Q3; mirrors homework.
4. **Order of the sides** — `leftIds`/`rightIds` fix the check order; on-screen position is wherever the teacher placed the blocks (no shuffling, no server-imposed layout).
5. **Visitor interaction** — selection-based pairing: click an item of one side then an item of the other; each pair gets a number badge **and** colour (not colour-only); clicking a paired item unpairs it; Escape / re-click clears the selection. Items are focusable, `aria-pressed`, with an accessible name built from the item (button label, text content, image alt or "Imagen N") plus "emparejado con …". *Rejected*: drag-and-drop (conflicts with the spec 075 `DndContext`, harder on touch/keyboard), connector lines (layout-dependent, out of scope).
6. **Item wrapper for text/image** — inside the page-level `MatchingProvider`, a TEXT/IMAGE/BUTTON block with role LEFT/RIGHT renders inside `MatchingItem` (a `role="button"` wrapper); links inside a linked text item stay visible but do not navigate while the activity is playable (selection wins). Outside the provider (builder) blocks stay plain.
7. **Check** — extend `POST /lesson-page-blocks/{id}/check` with `{pairs:[rightId|null…]}` (one per left in `leftIds` order); response reuses `results` (per left) + `correct` + `explanation` only when all right. Wrong length or unknown/duplicate-use ids: unknown id → that pair wrong; length mismatch → 422.
8. **Reveal** — extend `POST …/{id}/reveal` returning `{pairs:[rightId…], explanation?}` in `leftIds` order (`RevealAnswerResponse.answer` becomes nullable, NON_NULL). The "3 wrong checks" gate is page behaviour only (as fill-in-the-answer). Revealing exposes only the key, which the check would also eventually expose; acceptable per spec.
9. **Public data** — `PageBlock.publicContent()` returns `{prompt}`; `getLessonView` adds `leftIds` and `rightIds` (existing, in order — not secret, they only list positions) and tags each linked block of a playable activity with `activityId` + `activityRole` `LEFT`/`RIGHT`.
10. **Cleanup** — application-side `MatchingContent.without(removed)`: removed left drops its pair; removed right drops its pair (the left stays unpaired → activity unplayable until fixed); deleting the activity never deletes blocks.
11. **Playable** — ≥ 2 existing left items, each with a pair whose right item exists. Else omitted from the public lesson; `check`/`reveal` → 404.
12. **Layout rules** — not allowed in a group (`PageLayout`, front-end `Arrangement.noGroup`), not on theory lessons (`TheoryBlocks` unchanged: whitelist already excludes it).
13. **Migration number** — V56 (V55 is the latest).
14. **i18n** — es/en/ro keys under the existing lessons-builder namespace.

## Open items

None.
