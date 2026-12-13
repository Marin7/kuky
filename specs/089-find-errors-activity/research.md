# Research: Find the Errors Activity Block (spec 089)

No `NEEDS CLARIFICATION` remained in the Technical Context (the spec's two clarifications settled item types and the error count). The decisions below settle the open design points against the existing linked-activity code (specs 074–088).

## R1 — Storage: links in JSONB, no new table or column

- **Decision**: new block type `FIND_ERRORS`; `content` = `{prompt, explanation, items:[{id, wrong, correction}]}` (teacher order). Flyway `V66__find_errors_blocks.sql` only widens `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check` (V65 is the latest). `lesson_page_published_blocks` has no type check (V58).
- **Rationale**: identical to SORT/CLASSIFY; publish/discard, block limit, deletion and the teacher endpoints work unchanged. One list of `{id, wrong, correction}` (like CLASSIFY's `items:[{id, categoryId}]`) keeps the mark and correction next to the link, so unlinking drops both at once.
- **Alternatives**: `itemIds` + separate `errorIds`/`corrections` map (rejected — three structures to keep in step); a link table (rejected — no other activity has one).

## R2 — Normalization rules

- **Decision**: pure `FindErrorsContent.normalize`: prompt/explanation trimmed, control characters removed, 0–300 each; 0–**20** distinct item UUIDs (over 20 → `409 ACTIVITY_FULL`); `wrong` boolean (missing → false); `correction` plain text trimmed, whitespace collapsed, ≤ 100, and must be empty when `wrong` is false (else 422). An empty draft is valid; playability is separate.
- **Rationale**: spec FR-002 and the 20-item limit (Assumptions). Refusing a correction on a correct item (rather than silently dropping it) matches the spec edge case; the editor clears it on unmark so the teacher never hits it.

## R3 — Playability and public shape

- **Decision**: playable ⇔ ≥ 2 existing items (BUTTON/TEXT/IMAGE still on the page), ≥ 1 of them wrong and ≥ 1 correct. Public content is `{prompt, errorCount, itemIds}`: `errorCount` = number of existing wrong items; `itemIds` = existing items in **page reading order** (`SortContent.readingOrder`), never teacher order. Each linked block of a playable activity carries `activityId` + `activityRole: "FIND_ITEM"`. `PageBlock.publicContent()` returns just `{prompt}` for the type; the assembler adds the rest. Non-playable → left out; blocks untagged.
- **Rationale**: FR-005/FR-007. The count is public by clarification. Teacher order could leak (a teacher may list errors first), reading order cannot.

## R4 — Check / reveal contract

- **Decision**: extend `CheckAnswerRequest` with `selected: List<String>` (marked block ids). 422 when missing, size ≠ `errorCount`, duplicate, or an id not among the existing items. Response `{correct, results:[bool per selected, request order], explanation?, corrections?}` — `corrections` (map blockId → correction, only non-empty ones) and `explanation` only when correct. Extend `RevealAnswerResponse` with `errorIds` (existing wrong items, reading order) and `corrections`. Both new fields `NON_NULL`, so other types are unchanged.
- **Rationale**: same dispatch-by-type as the others. Results cover only marked blocks, so a wrong check never reveals an unmarked error (FR-008). Since the selection size equals the error count, "all marked are errors" ⇔ "found every error".
- **Alternatives**: results per item in `itemIds` order (rejected — would reveal which unmarked items are wrong).

## R5 — Identity, not content

- **Decision**: a marked block is right iff its id is a wrong item. No key comparison.
- **Rationale**: the same word ("es") can be right in one place and wrong in another (spec edge case). Unlike SORT, interchangeability would be wrong here.

## R6 — Interaction

- **Decision**: page-level `FindErrorsProvider` (`components/lessons/FindErrorsContext.tsx`, inside `BlockRenderer` alongside the other providers) keeps per activity: `marked` (ordered set of ids), `results` (id → bool after a check), `corrections`, `status` (`idle | checking | wrong | right | revealed | gone`), `wrongTries`, `explanation`, `capHint`. `BlockView` renders a BUTTON/TEXT/IMAGE with role `FIND_ITEM` as `FindErrorsItem` only inside the provider: a `role="button"` wrapper with `aria-pressed`, Enter/Space, visible marked ring, ✓/✗ after a check, the correction shown beside a wrong item once right/revealed; links inside a text item do not navigate; a button's audio clip still plays (pass `blockId` to `ButtonBlockView` like `MatchingItem`). At the cap, activating an unmarked item does nothing and shows "Desmarca uno primero" in the activity block (polite live region). Changing marks after a wrong check clears that block's mark result.
- **Rationale**: same model as `MatchingItem`; no drag needed.

## R7 — Page completion and page-level Comprobar

- **Decision**: add `FIND_ERRORS` to `ACTIVITY_BLOCK_TYPES` (`lib/pageProgress.ts`); `FindErrorsBlockView` reports done via `useReportActivityDone` (right or revealed) and joins `useMergedCheck` with `ready` = marks count equals `errorCount`.

## R8 — Builder

- **Decision**: **Añadir actividad de encontrar errores** (top level, not theory) → `FindErrorsEditor` (instruction; `LinkedBlocksPicker` for BUTTON/TEXT/IMAGE, max 20; per linked item an "Es un error" checkbox and, when checked, a correction input ≤ 100; explanation); `FindErrorsBlockCard` (items with ✗/✓ and corrections, error count, what is missing: "al menos 2 elementos", "marca al menos un error", "deja al menos un elemento correcto"); try-it `FindErrorsPreview` (own provider, local check/reveal from the admin content). Linked blocks badge: **Elemento de una actividad de encontrar errores** (+ "· error" when marked). Vista previa uses `BlockRenderer localChecks` with admin content (`items`), like the others. `Arrangement.noGroup`, `PageLayout` and `TheoryBlocks` exclude the type.
