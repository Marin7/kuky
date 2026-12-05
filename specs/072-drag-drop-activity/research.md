# Research: Drag-and-Drop Activity

## Decision 1: new block type `DRAG_DROP`, content in the homework canonical shape
**Rationale**: `{prompt, bank:[{id,label}], blanks:[{correctBankIds}], explanation}` is exactly homework's canonical `structure_json` plus the prompt and an explanation, so `DragDropStructureSupport.resolve/isBankReusable` and the any-of-per-blank rule are reused as-is and teachers' mental model carries over. Childless and top level, like FILL_ANSWER/TRUE_FALSE.
**Alternatives**: a container with child blocks per chip (ACTIVITY-style) — rejected: chips are not independently positioned blocks and would burn the 100-block page budget.

## Decision 2: the public content is a whitelisted `{prompt, bank, bankReusable}`
**Rationale**: playing requires the chip ids and labels, so `publicContent()` cannot be `{prompt}` only. It builds a fresh node from `prompt`, `bank` (id + label only) and the derived `bankReusable`; `blanks`/`explanation` are never copied. The blank count is derived from the prompt by the client (`___`), as in homework.

## Decision 3: reuse `POST /lesson-page-blocks/{id}/check` with a `placements` field
**Rationale**: one public endpoint and one `permitAll` rule; `CheckAnswerRequest` gains `List<String> placements` (chip id or null per blank, in blank order). Missing/`null` list → 422; wrong length → wrong-length is a malformed request → 422; unknown chip id or a null entry → just wrong (a stale page must not error); non-playable/unknown block → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`. Right ⇔ every blank's placed id ∈ that blank's `correctBankIds`. Duplicate placements are not rejected (reusable banks allow them; the UI prevents them for exclusive banks, as in homework).

## Decision 4: no reveal endpoint
**Rationale**: spec Assumptions; unlimited retries already allow reaching the answer, and a reveal would need a "show arrangement" UI for little value.

## Decision 5: visitor drag uses `@dnd-kit/core` plus a click-select path
**Rationale**: homework's `DragDropQuestion` uses HTML5 drag events, which do not fire on touch screens (there only click-select works), but FR-007/FR-014/SC-005 require touch drag. `@dnd-kit/core` is already a dependency (builder reordering) and supplies pointer + touch + keyboard sensors with accessibility announcements. The new view also keeps select-chip-then-blank (the keyboard/screen-reader and fallback path). `DragDropQuestion` is left untouched (FR-013).
**Alternatives**: extend `DragDropQuestion` — rejected: it is homework-coupled (enumeration stripping, result units) and changing it risks homework regressions; HTML5 drag only — rejected: no touch.

## Decision 6: shuffle on the client, once per page load
**Rationale**: spec clarification. The visitor bank is shuffled in a `useMemo`/state keyed by the bank's ids (existing `shuffle` in `lib/utils.ts`); SSR must render deterministically, so the shuffle runs in an effect after mount (server HTML uses authored order for one frame — acceptable, never interactive before hydration). Builder and preview keep authored order.

## Decision 7: limits
**Rationale**: prompt 1–500, blanks 1–10, bank 1–30 chips of 1–40 characters, 1–10 accepted per blank, explanation 0–300. A bank may be smaller than the blank count (reuse) or larger (distractors) — same as homework — so the spec's earlier "at least as many chips as blanks" was dropped. Homework requires ≥ 2 blanks (its question kind is "multi"); a lesson activity allows 1. Chip ids: unique, 1–64 chars of `[A-Za-z0-9_-]` (client-generated like homework). Draft state (no blank / blank without accepted chip / empty bank) allowed only on create, every teacher update must be playable-complete (else 422), mirroring FILL_ANSWER.

## Decision 8: migration `V49`
**Rationale**: next free number after V48 (TRUE_FALSE); only widens `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check`. No data conversion; the `image_id` check already forbids images here.

All Technical Context items resolved; no NEEDS CLARIFICATION remain.
