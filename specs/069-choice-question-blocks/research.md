# Research: Lesson Page Choice Questions

## Decision 1 — One dedicated block type
**Decision**: `CHOICE_QUESTION` in `lesson_page_blocks.type` (15 chars, fits `VARCHAR(20)`), content `{prompt, options, correctIndex}` in JSONB; migration `V45`.
**Rationale**: Same pattern as BUTTON/TEXT_INPUT: reuses ordering, rows, groups, locking, limit, cascade and teacher-only endpoints. A question and its options are one unit.
**Alternatives**: composing TEXT + several BUTTON blocks (rejected: buttons are inert and nothing links them to a question); a new table (rejected: nothing to persist per visitor).

## Decision 2 — Keep the answer out of public data
**Decision**: Add `PageBlock.publicContent()` next to `viewContent()`. It returns `viewContent()` for every type except `CHOICE_QUESTION`, where it drops `correctIndex`. `LessonPageService.getLessonView` (top-level **and** group-child paths) uses `publicContent()`; the admin responses keep `viewContent()`.
**Rationale**: One choke point on the only public read path (`GET /api/v1/lessons/{id}`), so a future block type with secrets has the same seam.
**Alternatives**: separate "answers" table (rejected: extra join and migration for one integer); sending a hash of the answer (rejected: 2–4 options make it trivially reversible and adds client crypto).

## Decision 3 — Check endpoint
**Decision**: `POST /api/v1/lesson-page-blocks/{id}/check` with `{optionIndex}` → `200 {correct}`. Opened in `SecurityConfig` for POST on that exact pattern. Lives in `LessonViewController` (public lesson reads already live there) and a `PageBlockService.check` method, read-only transaction, no writes.
**Rationale**: Mirrors how public lesson reads are opened; admin routes stay under `/api/v1/admin/**` so there is no collision. CSRF is disabled app-wide and this endpoint mutates nothing and needs no cookie.
**Alternatives**: put it under `/api/v1/learning/**` (rejected: requires STUDENT and the lessons are public); return the correct index on a wrong answer (rejected: defeats retries and leaks the answer).

## Decision 4 — Option identity
**Decision**: Options are an ordered array of strings and the correct one is `correctIndex` (0-based). The check takes `optionIndex`.
**Rationale**: Simplest model; the whole content is replaced on edit, so there is no partial-update drift. Stale-page clicks after an edit are an accepted edge case.
**Alternatives**: stable option ids (rejected as YAGNI; add them when answers are stored, since then identity matters).

## Decision 5 — Validation
**Decision**: Pure `ChoiceQuestionContent.normalize` whitelist, same style as `ButtonContent`/`TextInputContent`: prompt trimmed, control-free, 1–300; 2–4 options, each trimmed, control-free, 1–100, distinct case-insensitively; `correctIndex` an integer within range. Anything else → 422 (`IllegalArgumentException`). Unknown keys dropped. Limits mirrored in `lib/pageBlocks.ts`.

## Decision 6 — Front-end behavior
**Decision**: `ChoiceQuestionBlockView` takes a `check(optionIndex) → Promise<boolean>` prop. The public page passes the API call; the builder preview passes a local comparison against the draft's `correctIndex`. State machine: `idle → checking → (wrong | correct)`; `wrong` allows another click; `correct` locks; a thrown check shows the retry message and returns to the previous state. Options are `<button type="button">` in a `role="group"` labelled by the question; result text sits in an `aria-live="polite"` region. React text children only.

## Decision 7 — Teacher defaults
**Decision**: "Añadir pregunta" creates the block immediately with a placeholder question, two placeholder options and option 1 correct (valid content), then opens the editor, like buttons. Empty content would be invalid and the create call must succeed.

No NEEDS CLARIFICATION items remain; the retry/explanation/single-answer choices are recorded as assumptions in the spec.
