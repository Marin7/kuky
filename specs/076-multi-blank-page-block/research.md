# Research: Multi-Blank Activity Block

> **Revised 2026-12-06**: the block was reworked to link existing `TEXT_INPUT` blocks as blanks (like the other activities) instead of owning a `___` passage. Where this document mentions the passage, gaps or `alignBlanks`, read: linked text boxes (`blanks[].inputId`), `MultiBlankContext`/`LinkedBlankBox`, `blankIds`. See [data-model.md](data-model.md), [contracts/api.md](contracts/api.md) and the `CLAUDE.md` bullet.

## R1 — Self-contained or linked?
- **Decision**: Self-contained: the block owns the passage and its inline inputs.
- **Rationale**: Specs 074–076 moved activities to *linking* existing blocks, but a passage with inputs *inside running text* cannot be built from separately placed TEXT_INPUT blocks (they are laid out as boxes in rows, not inline). The spec (accepted in clarify) describes an inline passage.
- **Alternatives**: link N TEXT_INPUT blocks + a TEXT block (loses inline placement, makes the teacher build N blocks); rejected.

## R2 — Gap parsing
- **Decision**: Reuse the homework rule: exactly `___` not adjacent to another underscore. Back-end: `BlankPassageParser.countBlanks/splitSegments` (public final, in `learning.service`); front-end: `splitPromptSegments` in `lib/blankTokens.ts`.
- **Rationale**: Identical behaviour to homework; no new parser to keep in sync.

## R3 — Matching rule
- **Decision**: Use `FillAnswerContent.matchKey` (trim, collapse whitespace, NFC, lower-case; accents and punctuation significant).
- **Rationale**: Same rule as the sibling lesson activity. Homework (`QuestionScoring.normalize`) only strips + lower-cases, so ours differs only by collapsing inner whitespace runs (more lenient, never stricter). Spec wording was aligned to say so.
- **Alternatives**: copy homework's exact rule — rejected for inconsistency inside lessons.

## R4 — Limits
- Passage 1–1,000 chars; gaps 1–10 (clarified); accepted answers per gap 1–10 (`ExerciseStructureLimits.MAX_ACCEPTED_PER_BLANK`); each answer ≤ 100; explanation ≤ 300; typed text over 500 chars is wrong. Mirrored in `lib/pageBlocks.ts` as `MULTI_BLANK_*`.
- Over-limit gaps → 422 (`IllegalArgumentException` like other normalizers); the 409 `ACTIVITY_FULL` is for linked activities and is not used here.

## R5 — Check API
- **Decision**: Extend the existing public `POST …/check`: request gains `answers: string[]` (one per gap, in order); response gains `results: boolean[]` (per gap) next to `correct`; `explanation` only when all right. Length ≠ gap count → 422; non-playable / not found → 404.
- **Rationale**: No new endpoint, same dispatch-by-type pattern; per-gap feedback needs `results`.
- **Leak check**: `results` reveals only right/wrong per typed value, same as FILL_ANSWER's boolean; no reveal endpoint.

## R6 — Public content choke point
- `PageBlock.publicContent()` returns `{prompt}` for MULTI_BLANK (passage only), like ACTIVITY/FILL_ANSWER. Gap count is derived client-side from the passage. Non-playable blocks are filtered out in `LessonPageService.getLessonView`.

## R7 — DB
- `V55` drops/re-adds `lesson_page_blocks_type_check` and `lesson_page_blocks_group_no_nesting_check` adding `MULTI_BLANK` (pattern of V54). No data migration.

## R8 — Theory lessons and groups
- `TheoryBlocks.isAllowed` is a whitelist (TEXT/IMAGE/GROUP), so MULTI_BLANK is refused for free; the builder hides the button via the same lesson-kind check. Groups: `PageLayout.validate` and `Arrangement.noGroup` list it as non-nestable.

## R9 — Passage line breaks (deferred from clarify)
- Passage is a plain textarea; newlines are kept and rendered with `whitespace-pre-wrap`. No formatting.
