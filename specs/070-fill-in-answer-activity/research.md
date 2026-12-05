# Research: Fill-in-the-Answer Activity

**Decision 1 — new block type `FILL_ANSWER`, not an option of `ACTIVITY`.**
Rationale: `ACTIVITY` is a container of BUTTON children; a typed answer has no children. A separate type keeps both validators small and the type discriminator already exists (`lesson_page_blocks.type`, widened by every block feature). Alternatives: a `kind` field on ACTIVITY (couples two unrelated shapes, risks breaking existing activities); a TEXT_INPUT child inside ACTIVITY (reintroduces nesting rules and loses the inline `___` box).

**Decision 2 — content as JSONB `{prompt, answers, explanation}`, no new table.**
Rationale: every block type stores validated JSONB; limits (prompt 1–300, answers 1–5 × 1–100, explanation 0–300) are enforced by a whitelist normalizer like `ActivityContent`. Alternative: an `answers` table — rejected (YAGNI, 5 short strings).

**Decision 3 — matching: trim, collapse whitespace runs, Unicode NFC, `toLowerCase(Locale.ROOT)`; compare equal.**
Rationale: spec FR-008 (case/space-insensitive, accent- and punctuation-sensitive). NFC avoids a typed "é" typed as e + combining accent failing. Duplicates ignoring the same normalisation are stored once (first spelling kept). Alternative: strip accents (rejected by clarification).

**Decision 4 — check via the existing endpoint, dispatched by block type.**
`POST /api/v1/lesson-page-blocks/{id}/check` takes `{buttonId}` for ACTIVITY and `{answer}` for FILL_ANSWER; a wrong-shaped body → 422, unknown/non-playable → 404 `LESSON_PAGE_BLOCK_NOT_FOUND`, unchanged semantics. Alternative: a separate endpoint — rejected; same security rules, same controller, same `permitAll` matcher.

**Decision 5 — reveal as `POST /api/v1/lesson-page-blocks/{id}/reveal`.**
Returns `{answer, explanation?}` (first accepted answer in teacher order). POST (not GET) so it is never cached or prefetched. The 3-wrong-tries gate is page state only (spec clarification: accepted for ungraded practice). Alternative: send the attempt count to the server — no value, it can be forged.

**Decision 6 — public JSON carries only `{prompt}`; non-playable blocks omitted.**
`PageBlock.publicContent()` already is the choke point; extend it. Playable = ≥ 1 accepted answer.

**Decision 7 — inline blank: the first `___` in the prompt becomes the input; else the input sits below.**
Pure front-end string split in `FillAnswerBlockView`, reused by the builder preview so both render identically. Prompt remains plain text (no HTML), rendered as React text nodes.

**Decision 8 — builder: `FILL_ANSWER` is excluded from group arrangement (`noGroup`) like ACTIVITY and appears as its own card with Edit/move/delete and a local try-it preview.**
Local preview uses the same `normalizeAnswer` as the server (mirrored test vectors).

No NEEDS CLARIFICATION remain.
